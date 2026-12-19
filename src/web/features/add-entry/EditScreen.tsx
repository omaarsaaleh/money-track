import { useParams } from 'react-router'
import { useEntry } from '../../hooks'
import { EditForm } from './EditForm'
import { EntryNotFound } from './EntryNotFound'

export default function EditScreen() {
  const { id = '' } = useParams()
  const entry = useEntry(id)

  return entry ? <EditForm key={entry.id} entry={entry} /> : <EntryNotFound />
}
