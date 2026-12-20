import { useState } from 'react';
import Modal from './Modal';
import TravelForm from './TravelForm';

// Used for both "Add New Travel" (record = null) and editing an existing record.
export default function EditTravelModal({ record, onClose, onCreate, onUpdate }) {
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const editing = Boolean(record);

  async function handleSubmit(values) {
    setSubmitting(true);
    setServerError('');
    const result = editing ? await onUpdate(record.id, values) : await onCreate(values);
    if (result.ok) {
      onClose(true); // parent shows the success toast
    } else {
      setServerError(result.message);
      setSubmitting(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit Travel Record' : 'Add New Travel'} onClose={() => onClose(false)} locked={submitting}>
      <TravelForm
        initial={record}
        onSubmit={handleSubmit}
        onCancel={() => onClose(false)}
        submitting={submitting}
        serverError={serverError}
      />
    </Modal>
  );
}
