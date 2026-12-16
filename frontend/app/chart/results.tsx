import { useLayoutEffect, useRef } from 'react'
import { AnimeCard } from './cards'
import type { Show } from './model'

export function Results({
  shows,
  onOpen,
  list = false,
}: {
  shows: Show[]
  onOpen: (show: Show) => void
  list?: boolean
}) {
  const grid = useRef<HTMLDivElement>(null)
  const previous = useRef(new Map<string, DOMRect>())
  useLayoutEffect(() => {
    const root = grid.current!
    const rect = root.getBoundingClientRect()
    const positions = new Map<string, DOMRect>()
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const moves = Array.from(root.querySelectorAll<HTMLElement>('[data-show]')).map((el) => {
      const id = el.dataset.show!
      const box = el.getBoundingClientRect()
      const next = new DOMRect(box.left - rect.left, box.top - rect.top)
      positions.set(id, next)
      return { el, before: previous.current.get(id), next, visible: box.top < innerHeight && box.bottom > 0 }
    })
    if (!reduce && previous.current.size)
      for (const { el, before, next, visible } of moves) {
        if (!visible || !el.animate) continue
        if (!before) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 })
        else if (before.x !== next.x || before.y !== next.y)
          el.animate(
            [{ translate: before.x - next.x + 'px ' + (before.y - next.y) + 'px' }, { translate: '0 0' }],
            { duration: 220, easing: 'ease-out' },
          )
      }
    previous.current = positions
  }, [shows, list])
  return (
    <div ref={grid} className={'showGrid ' + (list ? 'list' : '')}>
      {shows.map((s) => (
        <AnimeCard key={s.anime_id} show={s} onOpen={onOpen} />
      ))}
    </div>
  )
}
