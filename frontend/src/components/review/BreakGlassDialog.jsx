import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, ShieldAlert, Timer, X } from 'lucide-react';
import { extractErrorMessage, patientLinkApi } from '../../api/client';

export function BreakGlassDialog({ open, pairId, onClose, onSuccess }) {
  const dialogRef = useRef(null);
  const [pin, setPin] = useState('');
  const [fieldCategory, setFieldCategory] = useState('name');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setPin('');
      setErrorMsg('');
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const handleClose = () => {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await patientLinkApi.requestBreakGlass({
        pair_id: pairId,
        field_category: fieldCategory,
        supervisor_pin: pin,
        reviewer_role: 'Senior Clinical Supervisor',
      });
      onSuccess?.(res.data);
      handleClose();
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="breakglass-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#0F172A] p-6 text-slate-100 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 id="breakglass-title" className="text-base font-bold text-white">
              Tier-3 Break-the-Glass Unmask
            </h1>
            <p className="text-xs text-slate-400">Supervisor Dual-Authorization Required</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close break-glass dialog"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3 text-xs text-amber-100 space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Strict Academic Audit Rule
          </p>
          <p>
            Reveals <strong>one synthetic field only</strong> for 60 seconds. Audit log records Pair ID{' '}
            (<code className="text-cyan-300">{pairId}</code>), role, and category — never the unmasked value.
          </p>
        </div>

        <div className="space-y-1">
          <label htmlFor="bg-field-select" className="block text-xs font-medium text-slate-300">
            Select Single Field to Unmask
          </label>
          <select
            id="bg-field-select"
            value={fieldCategory}
            onChange={(e) => setFieldCategory(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="name">Synthetic Name</option>
            <option value="phone">Synthetic Phone</option>
            <option value="date_of_birth">Synthetic Date of Birth</option>
            <option value="address">Synthetic Address</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="bg-pin-input" className="block text-xs font-medium text-slate-300">
            Supervisor Demo PIN
          </label>
          <p id="bg-pin-hint" className="text-[11px] text-slate-400">
            For this synthetic academic prototype, the demo supervisor PIN is <code className="text-cyan-300">1234</code>.
          </p>
          <input
            id="bg-pin-input"
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            aria-describedby="bg-pin-hint"
            required
            autoFocus
            placeholder="Enter 1234"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white font-mono"
          />
        </div>

        {errorMsg && (
          <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
            {errorMsg}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            {submitting ? 'Authorizing...' : 'Authorize 60s Reveal'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
