import { Fragment, type ReactNode } from 'react'

/**
 * 轻量富文本：只支持 **加粗** 与 `行内代码`。
 * 直接产出 React 节点，由 React 负责转义，绝不使用 innerHTML，天然免疫 XSS。
 */
export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = []
  const pattern = /\*\*([\s\S]+?)\*\*|`([^`]+)`/g
  let cursor = 0
  let key = 0
  let match = pattern.exec(text)

  while (match !== null) {
    if (match.index > cursor) {
      parts.push(<Fragment key={key++}>{text.slice(cursor, match.index)}</Fragment>)
    }
    if (match[1] !== undefined) {
      parts.push(<strong key={key++}>{match[1]}</strong>)
    } else {
      parts.push(<code key={key++}>{match[2] ?? ''}</code>)
    }
    cursor = pattern.lastIndex
    match = pattern.exec(text)
  }

  if (cursor < text.length) {
    parts.push(<Fragment key={key++}>{text.slice(cursor)}</Fragment>)
  }

  return <>{parts}</>
}
