import { useState } from 'react'
import { CalendarDays, Clock3, Plus, Trash2 } from 'lucide-react'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import { useProvider } from '../useProvider.js'
import { providerDateOffset } from '../providerData.js'

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function timeValue(value) {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

export default function AvailabilityPage() {
  const { availability, center, updateAvailability, addHoliday, removeHoliday } = useProvider()
  const [workingDays, setWorkingDays] = useState(availability.workingDays)
  const [slots, setSlots] = useState(availability.slots)
  const [openTime, setOpenTime] = useState(availability.openTime)
  const [closeTime, setCloseTime] = useState(availability.closeTime)
  const [open247, setOpen247] = useState(availability.open247)
  const [holidayDate, setHolidayDate] = useState('')
  const [holidayLabel, setHolidayLabel] = useState('')
  const [slotForm, setSlotForm] = useState({ label: '', start: '', end: '', capacity: '6' })
  const [error, setError] = useState('')

  function toggleDay(day) {
    setWorkingDays((current) => current.includes(day) ? current.filter((item) => item !== day) : weekDays.filter((item) => current.includes(item) || item === day))
  }

  function updateSlot(slotId, key, value) {
    setSlots((current) => current.map((slot) => slot.id === slotId ? { ...slot, [key]: value } : slot))
  }

  function handleSave(event) {
    event.preventDefault()
    if (!workingDays.length) {
      setError('Choose at least one working day.')
      return
    }
    if (!open247 && timeValue(openTime) >= timeValue(closeTime)) {
      setError('Closing time must be later than opening time. Set 24-hour care in centre management for round-the-clock service.')
      return
    }
    for (let index = 0; index < slots.length; index += 1) {
      const slot = slots[index]
      if (!slot.label.trim() || timeValue(slot.start) >= timeValue(slot.end) || Number(slot.capacity) < 1 || Number(slot.capacity) > center.capacity) {
        setError(`Check the name, times, and capacity for “${slot.label || 'unnamed slot'}”.`)
        return
      }
      if (slots.slice(index + 1).some((other) => timeValue(slot.start) < timeValue(other.end) && timeValue(other.start) < timeValue(slot.end))) {
        setError(`“${slot.label}” overlaps another sample time slot.`)
        return
      }
    }
    updateAvailability({ workingDays, openTime, closeTime, open247, slots: slots.map((slot) => ({ ...slot, capacity: Number(slot.capacity) })) })
    setError('')
  }

  function handleAddSlot(event) {
    event.preventDefault()
    if (!slotForm.label.trim() || !slotForm.start || !slotForm.end || timeValue(slotForm.start) >= timeValue(slotForm.end)) {
      setError('Add a name and a valid start and end time for the slot.')
      return
    }
    if (Number(slotForm.capacity) < 1 || Number(slotForm.capacity) > center.capacity) {
      setError(`Slot capacity must be between 1 and ${center.capacity}.`)
      return
    }
    const newSlot = { ...slotForm, id: `slot-${Date.now()}`, capacity: Number(slotForm.capacity) }
    setSlots((current) => [...current, newSlot])
    setSlotForm({ label: '', start: '', end: '', capacity: '6' })
    setError('')
  }

  function handleAddHoliday(event) {
    event.preventDefault()
    if (holidayDate < providerDateOffset(0)) {
      setError('Choose today or a future date for a sample holiday.')
      return
    }
    if (availability.holidays.some((holiday) => holiday.date === holidayDate)) {
      setError('A sample holiday already exists on this date.')
      return
    }
    addHoliday({ date: holidayDate, label: holidayLabel.trim() })
    setHolidayDate('')
    setHolidayLabel('')
    setError('')
  }

  return (
    <div className="provider-page">
      <ProviderPageHeading eyebrow="Plan the little details" title="Availability & capacity" description="Set working days, sample time slots, holidays, and child limits for your centre." />
      <form className="provider-panel provider-form" onSubmit={handleSave}>
        <div className="provider-panel-heading"><div><p className="provider-eyebrow">Weekly rhythm</p><h2>Working days & centre hours</h2></div><span className="provider-panel-icon provider-tone-blue"><CalendarDays size={17} /></span></div>
        <fieldset className="provider-check-group provider-field-full"><legend>Working days <small>Choose at least one day.</small></legend><div className="provider-day-options">{weekDays.map((day) => <label key={day}><input type="checkbox" checked={workingDays.includes(day)} onChange={() => toggleDay(day)} /><span>{day.slice(0, 3)}</span></label>)}</div></fieldset>
        <div className="provider-form-grid provider-hours-grid"><label>Centre opens<input type="time" required value={openTime} onChange={(event) => setOpenTime(event.target.value)} /></label><label>Centre closes<input type="time" required value={closeTime} onChange={(event) => setCloseTime(event.target.value)} /></label></div>
        <label className="provider-check-single"><input type="checkbox" checked={open247} onChange={(event) => setOpen247(event.target.checked)} /><span>Centre provides 24-hour care</span></label>
        <div className="provider-slot-heading"><div><p className="provider-eyebrow">Capacity by time slot</p><h3>Sample care slots</h3></div><span>Centre max: {center.capacity} children</span></div>
        <div className="provider-slot-list">{slots.map((slot) => <div className="provider-slot-row" key={slot.id}><label>Slot name<input required value={slot.label} onChange={(event) => updateSlot(slot.id, 'label', event.target.value)} /></label><label>From<input type="time" required value={slot.start} onChange={(event) => updateSlot(slot.id, 'start', event.target.value)} /></label><label>To<input type="time" required value={slot.end} onChange={(event) => updateSlot(slot.id, 'end', event.target.value)} /></label><label>Children<input type="number" min="1" max={center.capacity} required value={slot.capacity} onChange={(event) => updateSlot(slot.id, 'capacity', event.target.value)} /></label><button className="provider-icon-action provider-action-reject" type="button" aria-label={`Remove ${slot.label}`} onClick={() => setSlots((current) => current.filter((item) => item.id !== slot.id))}><Trash2 size={15} /></button></div>)}</div>
        <div className="provider-form-actions"><button className="provider-button" type="submit"><Clock3 size={15} /> Save weekly availability</button></div>
      </form>
      <section className="provider-panel provider-add-slot-panel">
        <div className="provider-panel-heading"><div><p className="provider-eyebrow">Add a shift</p><h2>Create a time slot</h2></div><Plus size={18} /></div>
        <form className="provider-slot-add-form" onSubmit={handleAddSlot}>
          <label>Slot name<input required value={slotForm.label} onChange={(event) => setSlotForm((current) => ({ ...current, label: event.target.value }))} placeholder="e.g. Early morning care" /></label>
          <label>From<input type="time" required value={slotForm.start} onChange={(event) => setSlotForm((current) => ({ ...current, start: event.target.value }))} /></label>
          <label>To<input type="time" required value={slotForm.end} onChange={(event) => setSlotForm((current) => ({ ...current, end: event.target.value }))} /></label>
          <label>Capacity<input type="number" min="1" max={center.capacity} required value={slotForm.capacity} onChange={(event) => setSlotForm((current) => ({ ...current, capacity: event.target.value }))} /></label>
          <button className="provider-button provider-button-small" type="submit"><Plus size={14} /> Add slot</button>
        </form>
      </section>
      <div className="provider-panel provider-holidays-panel">
        <div className="provider-panel-heading"><div><p className="provider-eyebrow">Mark your calendar</p><h2>Holidays & closures</h2></div><CalendarDays size={18} /></div>
        <form className="provider-holiday-form" onSubmit={handleAddHoliday}><label>Date<input type="date" min={providerDateOffset(0)} required value={holidayDate} onChange={(event) => setHolidayDate(event.target.value)} /></label><label>Reason<input required minLength="2" maxLength="80" value={holidayLabel} onChange={(event) => setHolidayLabel(event.target.value)} placeholder="e.g. Centre maintenance" /></label><button className="provider-button provider-button-small" type="submit"><Plus size={14} /> Add holiday</button></form>
        <div className="provider-holiday-list">{availability.holidays.map((holiday) => <div key={holiday.id}><span><b>{holiday.label}</b><small>{new Date(`${holiday.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</small></span><button className="provider-icon-action provider-action-reject" type="button" aria-label={`Remove ${holiday.label}`} onClick={() => removeHoliday(holiday.id)}><Trash2 size={15} /></button></div>)}</div>
      </div>
      {error && <p className="provider-form-error" role="alert">{error}</p>}
      <p className="provider-form-footnote">All hours, capacity, and holidays are sample settings and do not control real availability or bookings.</p>
    </div>
  )
}
