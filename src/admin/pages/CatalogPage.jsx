import { useMemo, useState } from 'react'
import { Baby, Pencil, Plus, Search, Tags, Trash2 } from 'lucide-react'
import AdminConfirmDialog from '../components/AdminConfirmDialog.jsx'
import AdminFeedback from '../components/AdminFeedback.jsx'
import AdminPageHeading from '../components/AdminPageHeading.jsx'
import useAdminAction from '../hooks/useAdminAction.js'
import { useAdminData } from '../data/useAdminData.js'

const configurations = {
  categories: {
    title: 'Service categories',
    eyebrow: 'PLATFORM TAXONOMY',
    description: 'Manage the sample childcare service types shown across the Little Steps platform.',
    dataKey: 'categories',
    basePath: '/categories',
    nameLabel: 'Category name',
    icon: Tags,
    fields: [{ key: 'name', label: 'Category name', max: 70 }, { key: 'description', label: 'Description', max: 240, area: true }],
  },
  'age-groups': {
    title: 'Age groups',
    eyebrow: 'CHILDCARE CLASSIFICATION',
    description: 'Manage the sample child age ranges used for center discovery and booking.',
    dataKey: 'ageGroups',
    basePath: '/age-groups',
    nameLabel: 'Age group name',
    icon: Baby,
    fields: [{ key: 'name', label: 'Age group name', max: 50 }, { key: 'range', label: 'Age range', max: 60 }, { key: 'description', label: 'Description', max: 240, area: true }],
  },
}

export default function CatalogPage({ kind }) {
  const config = configurations[kind]
  const Icon = config.icon
  const { data } = useAdminData()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [draft, setDraft] = useState({})
  const action = useAdminAction()
  const items = data[config.dataKey]
  const rows = useMemo(() => items.filter((item) => `${item.name} ${item.description} ${item.range || ''}`.toLowerCase().includes(query.toLowerCase())), [items, query])

  function openForm(item) {
    action.clearFeedback()
    setEditing(item || { id: null })
    setDraft(item ? { ...item } : { name: '', description: '', ...(kind === 'age-groups' ? { range: '' } : {}), active: true })
  }

  async function save(event) {
    event.preventDefault()
    const creating = !editing.id
    const path = creating ? config.basePath : `${config.basePath}/${editing.id}`
    const success = await action.run(path, { method: creating ? 'POST' : 'PATCH', body: draft }, `Sample ${kind === 'categories' ? 'category' : 'age group'} ${creating ? 'added' : 'updated'}.`)
    if (success) setEditing(null)
  }

  async function remove() {
    if (!deleting) return
    const success = await action.run(`${config.basePath}/${deleting.id}`, { method: 'DELETE' }, `Sample ${deleting.name} deleted.`)
    if (success) setDeleting(null)
  }

  return (
    <>
      <AdminPageHeading eyebrow={config.eyebrow} title={config.title} description={config.description} action={<button className="admin-button" type="button" onClick={() => openForm(null)}><Plus size={14} /> Add {kind === 'categories' ? 'category' : 'age group'}</button>} />
      <AdminFeedback message={action.message} error={action.error} onDismiss={action.clearFeedback} />
      <div className="admin-card admin-panel">
        <div className="admin-toolbar"><label className="admin-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${kind === 'categories' ? 'services' : 'age groups'}`} aria-label={`Search ${config.title}`} /></label><span className="admin-count-label">{items.length} sample entries</span></div>
        <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>{config.nameLabel.toUpperCase()}</th>{kind === 'age-groups' && <th>AGE RANGE</th>}<th>DESCRIPTION</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>
          {rows.map((item) => <tr key={item.id}><td><span className="admin-table-primary">{item.name}</span></td>{kind === 'age-groups' && <td>{item.range}</td>}<td>{item.description}</td><td><span className={`admin-status ${item.active ? 'admin-status-active' : 'admin-status-suspended'}`}>{item.active ? 'Demo · Active' : 'Demo · Inactive'}</span></td><td><div className="admin-inline-actions"><button className="admin-icon-button" type="button" aria-label={`Edit ${item.name}`} onClick={() => openForm(item)}><Pencil size={14} /></button><button className="admin-icon-button admin-icon-danger" type="button" aria-label={`Delete ${item.name}`} onClick={() => setDeleting(item)}><Trash2 size={14} /></button></div></td></tr>)}
          {!rows.length && <tr><td className="admin-table-empty" colSpan={kind === 'age-groups' ? 5 : 4}><Icon size={17} /> No matching sample entries.</td></tr>}
        </tbody></table></div>
      </div>
      {editing && <div className="admin-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !action.busy) setEditing(null) }}><section className="admin-dialog" role="dialog" aria-modal="true" aria-labelledby="catalog-dialog-title"><button className="admin-dialog-close" type="button" aria-label="Close form" onClick={() => setEditing(null)}>×</button><span className="admin-dialog-icon"><Icon size={18} /></span><h2 id="catalog-dialog-title">{editing.id ? 'Edit sample entry' : 'Add sample entry'}</h2><p>Changes are stored only in the isolated demo dataset.</p><form onSubmit={save}>{config.fields.map((field) => <div className="admin-form-field" key={field.key}><label htmlFor={`catalog-${field.key}`}>{field.label}</label>{field.area ? <textarea id={`catalog-${field.key}`} value={draft[field.key] || ''} maxLength={field.max} required onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))} /> : <input id={`catalog-${field.key}`} value={draft[field.key] || ''} maxLength={field.max} required onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))} />}</div>)}<label className="admin-check admin-catalog-active"><input type="checkbox" checked={Boolean(draft.active)} onChange={(event) => setDraft((current) => ({ ...current, active: event.target.checked }))} />Active</label>{action.error && <p className="admin-dialog-error" role="alert">{action.error}</p>}<div className="admin-dialog-actions"><button className="admin-button admin-button-outline" type="button" disabled={action.busy} onClick={() => setEditing(null)}>Cancel</button><button className="admin-button" type="submit" disabled={action.busy}>{action.busy ? 'Saving…' : 'Save demo entry'}</button></div></form></section></div>}
      <AdminConfirmDialog open={Boolean(deleting)} title="Delete sample entry?" description={`This permanently removes the sample ${deleting?.name || 'entry'} from the isolated demo catalog. It does not change live platform services.`} confirmLabel="Delete demo entry" danger busy={action.busy} error={action.error} onCancel={() => setDeleting(null)} onConfirm={remove} />
    </>
  )
}
