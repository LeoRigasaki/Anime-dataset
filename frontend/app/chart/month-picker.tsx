import { useState } from 'react'
import { format } from 'date-fns'
import { ChevronDown, X } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { FEATURED_START_YEAR, FEATURED_END_YEAR } from '@/lib/dataset-window'
import type { Episode } from './model'
import type { Plan } from './schedule'

const years = Array.from(
  { length: FEATURED_END_YEAR - FEATURED_START_YEAR + 1 },
  (_, i) => FEATURED_START_YEAR + i,
)

type Props = {
  date: Date
  dark: boolean
  grouped: Map<string, Episode[]>
  filter: Plan['filter']
  searching: boolean
  onChoose: (date: Date) => void
}

export function MonthPicker({ date, dark, grouped, filter, searching, onChoose }: Props) {
  const [year, setYear] = useState(date.getFullYear())
  const counts = Array<number>(12).fill(0)
  for (const [day, episodes] of Array.from(grouped)) {
    if (day.startsWith(year + '-')) counts[Number(day.slice(5, 7)) - 1] += episodes.length
  }
  const unit = filter === 'All' ? 'episodes' : filter.toLowerCase()
  return (
    <Dialog.Root
      onOpenChange={(open) => {
        if (open) setYear(date.getFullYear())
      }}
    >
      <Dialog.Trigger
        className="monthTrigger"
        aria-label={'Choose month and year, ' + format(date, 'MMMM yyyy')}
      >
        {format(date, 'MMMM yyyy')}
        <ChevronDown />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dayScrim" />
        <Dialog.Content
          className={'chart monthPicker ' + (dark ? 'night' : '')}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            document.querySelector<HTMLButtonElement>('.pickerYears [aria-pressed=true]')?.focus()
          }}
        >
          <div className="pickerHeading">
            <Dialog.Title>Jump to month</Dialog.Title>
            <Dialog.Close aria-label="Close month picker">
              <X size={19} />
            </Dialog.Close>
          </div>
          <div className="pickerYears" role="group" aria-label="Year">
            {years.map((y) => (
              <button key={y} aria-pressed={year === y} onClick={() => setYear(y)}>
                {y}
              </button>
            ))}
          </div>
          <Dialog.Description>
            {' '}
            {searching ? 'Matching' : 'Scheduled'} {unit} in {year}
          </Dialog.Description>
          <div className="pickerMonths" role="group" aria-label="Month">
            {counts.map((n, i) => {
              const d = new Date(year, i, 1)
              const isSelected = date.getFullYear() === year && date.getMonth() === i
              return (
                <Dialog.Close
                  key={i}
                  aria-pressed={isSelected}
                  aria-label={format(d, 'MMMM yyyy') + ', ' + n + ' ' + (n === 1 ? unit.slice(0, -1) : unit)}
                  onClick={() => {
                    if (!isSelected) onChoose(d)
                  }}
                >
                  {format(d, 'MMM')}
                  <span>{n || '—'}</span>
                </Dialog.Close>
              )
            })}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
