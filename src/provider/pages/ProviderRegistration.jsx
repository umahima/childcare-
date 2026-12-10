import { useState } from 'react'
import { BadgeCheck, Download, FileCheck2, FilePlus2, ShieldCheck, Upload } from 'lucide-react'
import ProviderPageHeading from '../components/ProviderPageHeading.jsx'
import ProviderStatus from '../components/ProviderStatus.jsx'
import { useProvider } from '../useProvider.js'
import { apiErrorMessage } from '../../api/http.js'

const documentKinds = [
  { value: 'identity', label: 'Identity document' },
  { value: 'business-registration', label: 'Business registration' },
  { value: 'safety-plan', label: 'Safety plan' },
  { value: 'qualification', label: 'Qualification' },
  { value: 'other', label: 'Other supporting document' },
]

export default function ProviderRegistration() {
  const { provider, updateProvider, uploadDocuments } = useProvider()
  const [files, setFiles] = useState([])
  const [kind, setKind] = useState('business-registration')
  const [savingProfile, setSavingProfile] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function handleProfileSubmit(event) {
    event.preventDefault()
    if (!event.currentTarget.reportValidity()) return
    const form = new FormData(event.currentTarget)
    setSavingProfile(true)
    setError('')
    setMessage('')
    try {
      await updateProvider({
        ownerName: String(form.get('ownerName')).trim(),
        email: String(form.get('email')).trim(),
        mobile: String(form.get('mobile')).trim(),
        centerName: String(form.get('centerName')).trim(),
      })
      setMessage('Provider account details saved.')
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not save your provider profile.'))
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleDocumentUpload(event) {
    event.preventDefault()
    if (!files.length) {
      setError('Choose at least one document to upload.')
      return
    }
    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setError('Each file must be 5 MB or smaller.')
      return
    }
    setUploading(true)
    setError('')
    setMessage('')
    try {
      await uploadDocuments(files, kind)
      setFiles([])
      event.currentTarget.reset()
      setMessage('Documents uploaded securely for administrator review.')
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not upload the selected document.'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="provider-page">
      <ProviderPageHeading eyebrow="Provider onboarding" title="Business profile & verification" description="Keep your provider account details current and submit supporting documents for administrator review." />
      <div className="provider-profile-grid">
        <section className="provider-panel">
          <div className="provider-panel-heading"><div><p className="provider-eyebrow">Registration details</p><h2>Provider account</h2></div><span className="provider-panel-icon provider-tone-blue"><FileCheck2 size={17} /></span></div>
          <form className="provider-form" onSubmit={handleProfileSubmit}>
            <div className="provider-form-grid">
              <label>Owner name<input name="ownerName" required minLength="2" maxLength="70" defaultValue={provider.ownerName} autoComplete="name" /></label>
              <label>Email address<input name="email" type="email" required maxLength="100" defaultValue={provider.email} autoComplete="email" /></label>
              <label>Mobile number<input name="mobile" type="tel" required minLength="8" maxLength="16" pattern="\+?[0-9 ]{8,15}" defaultValue={provider.mobile} autoComplete="tel" /></label>
              <label>Center name<input name="centerName" required minLength="2" maxLength="120" defaultValue={provider.centerName} /></label>
            </div>
            <div className="provider-form-actions"><button className="provider-button" type="submit" disabled={savingProfile}>{savingProfile ? 'Saving…' : 'Save provider details'}</button></div>
          </form>

          <div className="provider-panel-heading provider-document-heading"><div><p className="provider-eyebrow">Private document storage</p><h2>Verification documents</h2></div><ShieldCheck size={18} /></div>
          <form className="provider-form" onSubmit={handleDocumentUpload}>
            <label>Document type<select value={kind} onChange={(event) => setKind(event.target.value)}>{documentKinds.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
            <label className="provider-upload-label" htmlFor="provider-documents"><span className="provider-upload-icon"><Upload size={18} /></span><span><b>Select verification documents</b><small>PDF, JPEG, or PNG · up to 5 MB per file</small></span><FilePlus2 size={17} /></label>
            <input id="provider-documents" className="provider-file-input" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple onChange={(event) => setFiles(Array.from(event.target.files || []))} />
            {files.length > 0 && <p className="provider-file-selection">{files.map((file) => file.name).join(' · ')}</p>}
            <div className="provider-documents-list"><b>Documents on file</b>{provider.documentRecords.length ? provider.documentRecords.map((document) => <span key={document.id}><FileCheck2 size={14} />{document.originalName} · {documentKinds.find((item) => item.value === document.kind)?.label || document.kind}<a href={`/api/provider/documents/${encodeURIComponent(document.id)}`} aria-label={`Download ${document.originalName}`}><Download size={14} /> Download</a></span>) : <small>No documents have been uploaded.</small>}</div>
            <p className="provider-form-footnote">Files are validated and stored privately. Only you and authorized administrators can access them.</p>
            {error && <p className="provider-form-error" role="alert">{error}</p>}
            {message && <p className="provider-form-message" role="status">{message}</p>}
            <div className="provider-form-actions"><button className="provider-button provider-button-outline" type="submit" disabled={uploading}>{uploading ? 'Uploading…' : 'Upload for review'}</button></div>
          </form>
        </section>
        <aside className="provider-panel provider-verification-card">
          <div className="provider-verification-art"><ShieldCheck size={26} /></div>
          <p className="provider-eyebrow">Verification status</p>
          <h2>Review progress</h2>
          <ProviderStatus status={provider.verification} />
          <p className="provider-verification-copy"><b>Administrator feedback</b><br />{provider.feedback || 'No feedback has been recorded.'}</p>
          <div className="provider-review-steps">
            <div className="provider-review-step provider-step-done"><span><BadgeCheck size={15} /></span><div><b>Provider profile</b><small>Account information saved</small></div></div>
            <div className={provider.documentRecords.length ? 'provider-review-step provider-step-done' : 'provider-review-step'}><span><FileCheck2 size={15} /></span><div><b>Documents</b><small>{provider.documentRecords.length} file{provider.documentRecords.length === 1 ? '' : 's'} submitted</small></div></div>
            <div className="provider-review-step"><span>3</span><div><b>Administrator review</b><small>Status is updated by an administrator</small></div></div>
          </div>
          <div className="provider-inline-notice"><ShieldCheck size={16} /><span>New documents return the provider account to pending review. Booking access requires approval.</span></div>
        </aside>
      </div>
    </div>
  )
}
