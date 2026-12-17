#!/usr/bin/env bash
# 将前端构建产物压缩，并通过同一把 SSH 私钥发布到多台云服务器的指定目录。
#
# 用法:
#   DEPLOY_TARGETS='...' SSH_KEY_PATH=~/.ssh/id_ed25519 scripts/deploy.sh dist
#
# 环境变量:
#   DEPLOY_TARGETS  必填。支持两种写法：
#                   1) JSON 数组：'[{"name":"aliyun","host":"1.2.3.4","port":22,"user":"root","path":"/var/www/prometheus-jianghu"}]'
#                   2) 多行文本：每行一条 user@host:port:/path（端口可省略，默认 22；# 开头为注释）
#   SSH_KEY_PATH    可选。私钥文件路径（不填则由 ssh 使用默认密钥/agent）
#   DRY_RUN         设为 1 时只校验配置并打包，不连接服务器
#
# 远端行为:
#   压缩包上传到 /tmp 后解压到 <目标目录的父目录>/.<目录名>-releases/<时间>-<版本>/，
#   再以原子方式把 <目标目录> 切换为指向新版本的软链接；旧版本目录首次部署会备份为
#   .<目录名>-backup-<时间>，常规发布只保留最近 5 个版本。
set -euo pipefail

usage() {
  sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'
}

if [ "${1:-}" = "-h" ] || [ "${1:-}" = "--help" ]; then
  usage
  exit 0
fi

if [ "$#" -ne 1 ]; then
  usage >&2
  exit 2
fi

DIST_DIR="$1"

if [ ! -d "$DIST_DIR" ]; then
  echo "错误: 构建产物目录不存在: $DIST_DIR" >&2
  exit 1
fi
if [ ! -f "$DIST_DIR/index.html" ]; then
  echo "错误: $DIST_DIR 中缺少 index.html，请确认前端已构建完成" >&2
  exit 1
fi
if [ -z "${DEPLOY_TARGETS:-}" ]; then
  echo "错误: 未设置 DEPLOY_TARGETS" >&2
  exit 1
fi

for bin in tar ssh scp; do
  command -v "$bin" >/dev/null 2>&1 || {
    echo "错误: 缺少命令 $bin" >&2
    exit 1
  }
done

if [ -n "${SSH_KEY_PATH:-}" ]; then
  if [ ! -f "$SSH_KEY_PATH" ]; then
    echo "错误: 私钥文件不存在: $SSH_KEY_PATH" >&2
    exit 1
  fi
fi

# 解析目标配置，输出 TSV: name<TAB>user<TAB>host<TAB>port<TAB>path
parse_targets() {
  local raw="$1"
  if [[ "$raw" =~ ^[[:space:]]*\[ ]]; then
    command -v python3 >/dev/null 2>&1 || {
      echo "错误: 解析 JSON 格式的 DEPLOY_TARGETS 需要 python3" >&2
      return 1
    }
    python3 - "$raw" <<'PY'
import json
import re
import sys

raw = sys.argv[1]
try:
    data = json.loads(raw)
except json.JSONDecodeError as exc:
    sys.exit(f"错误: DEPLOY_TARGETS 不是合法 JSON: {exc}")
if not isinstance(data, list) or not data:
    sys.exit("错误: DEPLOY_TARGETS 必须是非空 JSON 数组")

host_re = re.compile(r"^[A-Za-z0-9._:-]+$")
user_re = re.compile(r"^[A-Za-z0-9._-]+$")
seen = set()
for i, item in enumerate(data):
    if not isinstance(item, dict):
        sys.exit(f"错误: DEPLOY_TARGETS[{i}] 必须是对象")
    host = str(item.get("host", "")).strip()
    user = str(item.get("user", "root")).strip() or "root"
    port = str(item.get("port", 22)).strip() or "22"
    path = str(item.get("path", "")).strip()
    name = str(item.get("name") or f"{user}@{host}").strip()
    if not host_re.match(host):
        sys.exit(f"错误: DEPLOY_TARGETS[{i}].host 不合法: {host!r}")
    if not user_re.match(user):
        sys.exit(f"错误: DEPLOY_TARGETS[{i}].user 不合法: {user!r}")
    if not port.isdigit() or not (1 <= int(port) <= 65535):
        sys.exit(f"错误: DEPLOY_TARGETS[{i}].port 不合法: {port!r}")
    if not path.startswith("/") or path.rstrip("/") == "" or "/../" in f"{path.rstrip('/')}/" or "/./" in f"{path.rstrip('/')}/":
        sys.exit(f"错误: DEPLOY_TARGETS[{i}].path 必须是非根目录的绝对路径: {item.get('path')!r}")
    path = path.rstrip("/")
    if any(ch in name or ch in path for ch in ("\t", "\n", "\r")):
        sys.exit(f"错误: DEPLOY_TARGETS[{i}] 含非法控制字符")
    key = (user, host, int(port), path)
    if key in seen:
        sys.exit(f"错误: DEPLOY_TARGETS[{i}] 与前面的目标重复")
    seen.add(key)
    print("\t".join([name, user, host, str(int(port)), path]))
PY
    return
  fi

  local line lineno=0 name user host port path
  while IFS= read -r line || [ -n "$line" ]; do
    lineno=$((lineno + 1))
    line="${line%%#*}"
    # 去掉首尾空白
    line="$(printf '%s' "$line" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
    [ -n "$line" ] || continue
    if [[ "$line" =~ ^([^@:[:space:]]+)@([^@:[:space:]]+)(:([0-9]+))?:(/.*)$ ]]; then
      user="${BASH_REMATCH[1]}"
      host="${BASH_REMATCH[2]}"
      port="${BASH_REMATCH[4]:-22}"
      path="${BASH_REMATCH[5]}"
      path="${path%/}"
      name="${user}@${host}"
      if [ -z "$path" ] || [[ "$path" == *"/../"* ]] || [[ "$path/" == *"/./"* ]]; then
        echo "错误: DEPLOY_TARGETS 第 $lineno 行 path 不合法: $line" >&2
        return 1
      fi
      if ! [[ "$port" =~ ^[0-9]+$ ]] || [ "$port" -lt 1 ] || [ "$port" -gt 65535 ]; then
        echo "错误: DEPLOY_TARGETS 第 $lineno 行端口不合法: $line" >&2
        return 1
      fi
      printf '%s\t%s\t%s\t%s\t%s\n' "$name" "$user" "$host" "$port" "$path"
    else
      echo "错误: DEPLOY_TARGETS 第 $lineno 行格式不正确（应为 user@host:port:/path）: $line" >&2
      return 1
    fi
  done <<< "$raw"
}

TARGETS_TSV="$(parse_targets "$DEPLOY_TARGETS")"
if [ -z "$TARGETS_TSV" ]; then
  echo "错误: DEPLOY_TARGETS 中没有有效的目标" >&2
  exit 1
fi

STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
REV="${GITHUB_SHA:-$(git rev-parse --short HEAD 2>/dev/null || echo local)}"
REV="${REV:0:12}"
RELEASE_ID="${STAMP}-${REV}"
ARCHIVE_NAME="prometheus-jianghu-${RELEASE_ID}.tar.gz"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT
TARBALL="$TMP_DIR/$ARCHIVE_NAME"

echo "==> 压缩前端产物: $DIST_DIR -> $ARCHIVE_NAME"
tar -czf "$TARBALL" -C "$DIST_DIR" .
if command -v shasum >/dev/null 2>&1; then
  CHECKSUM="$(shasum -a 256 "$TARBALL" | awk '{print $1}')"
elif command -v sha256sum >/dev/null 2>&1; then
  CHECKSUM="$(sha256sum "$TARBALL" | awk '{print $1}')"
else
  CHECKSUM="(无可用的 sha256 工具)"
fi
ARCHIVE_SIZE="$(wc -c < "$TARBALL" | tr -d ' ')"
echo "    压缩包大小: ${ARCHIVE_SIZE} bytes"
echo "    SHA256: ${CHECKSUM}"

SSH_OPTS=(
  -o BatchMode=yes
  -o StrictHostKeyChecking=accept-new
  -o ConnectTimeout=15
  -o ServerAliveInterval=15
  -o ServerAliveCountMax=4
)
if [ -n "${SSH_KEY_PATH:-}" ]; then
  SSH_OPTS+=(-i "$SSH_KEY_PATH" -o IdentitiesOnly=yes)
fi

FAILED=0
TOTAL=0
SUCCEEDED=0
FAILED_NAMES=()

while IFS=$'\t' read -r name user host port target; do
  [ -n "${host:-}" ] || continue
  TOTAL=$((TOTAL + 1))
  echo "==> [$name] 发布到 ${user}@${host}:${port} -> ${target}"

  if [ "${DRY_RUN:-0}" = "1" ]; then
    echo "    [dry-run] 跳过上传与远端发布"
    SUCCEEDED=$((SUCCEEDED + 1))
    continue
  fi

  remote_tar="/tmp/${ARCHIVE_NAME}"
  if ! scp "${SSH_OPTS[@]}" -P "$port" "$TARBALL" "${user}@${host}:${remote_tar}"; then
    echo "错误: [$name] 上传压缩包失败" >&2
    FAILED=$((FAILED + 1))
    FAILED_NAMES+=("$name")
    continue
  fi

  # 远端命令参数逐个做 shell 转义后传给远端 bash
  remote_args="$(printf '%q ' "$target" "$remote_tar" "$RELEASE_ID" "$name")"
  if ! ssh "${SSH_OPTS[@]}" -p "$port" "${user}@${host}" "bash -s -- ${remote_args}" <<'REMOTE'
set -euo pipefail
target="$1"
tarball="$2"
release_id="$3"
name="$4"

parent="$(dirname "$target")"
base="$(basename "$target")"
releases="$parent/.$base-releases"
release="$releases/$release_id"

if [ ! -f "$tarball" ]; then
  echo "错误: [$name] 远端未找到压缩包: $tarball" >&2
  exit 1
fi
if ! mkdir -p "$release"; then
  echo "错误: [$name] 无法创建发布目录 $release（请确认 SSH 用户对 $parent 有写权限）" >&2
  exit 1
fi
if ! tar -xzf "$tarball" -C "$release"; then
  echo "错误: [$name] 解压失败" >&2
  rm -rf -- "$release"
  exit 1
fi
if [ ! -f "$release/index.html" ]; then
  echo "错误: [$name] 压缩包中缺少 index.html" >&2
  rm -rf -- "$release"
  exit 1
fi
chmod -R u=rwX,go=rX "$release"

if [ -e "$target" ] && [ ! -L "$target" ]; then
  backup="$parent/.$base-backup-$release_id"
  mv -- "$target" "$backup"
  echo "    原目录已备份到 $backup"
fi

ln -sfn "$release" "$target"

# 仅保留最近 5 个发布版本
if [ -d "$releases" ]; then
  ls -1dt "$releases"/* 2>/dev/null | tail -n +6 | while IFS= read -r old; do
    rm -rf -- "$old"
  done
fi

rm -f -- "$tarball"
echo "    已发布: $target -> $release"
REMOTE
  then
    echo "错误: [$name] 远端发布失败" >&2
    FAILED=$((FAILED + 1))
    FAILED_NAMES+=("$name")
    continue
  fi

  echo "    [$name] 发布成功"
  SUCCEEDED=$((SUCCEEDED + 1))
done <<< "$TARGETS_TSV"

echo "==> 发布汇总: 成功 ${SUCCEEDED}/${TOTAL}，失败 ${FAILED}/${TOTAL}"
if [ "$FAILED" -gt 0 ]; then
  echo "失败目标: ${FAILED_NAMES[*]}" >&2
  exit 1
fi
