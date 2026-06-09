"use client";

type PermissionPromptProps = {
  label: string;
  error: string | null;
  isRequesting: boolean;
  onLabelChange: (value: string) => void;
  onRequestLocation: () => void;
};

export function PermissionPrompt({
  label,
  error,
  isRequesting,
  onLabelChange,
  onRequestLocation,
}: PermissionPromptProps) {
  return (
    <div className="flex min-h-full flex-1 items-center justify-center bg-slate-950 px-6 py-12 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-black/40">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-emerald-400">
          Real-time location
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Share where you are
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Open this page on any device, allow location access, and everyone
          currently active will appear on the same map.
        </p>

        <label className="mt-8 block text-sm font-medium text-slate-300">
          Your name on the map
          <input
            className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white outline-none ring-emerald-500/40 transition focus:border-emerald-500 focus:ring-2"
            maxLength={32}
            onChange={(event) => onLabelChange(event.target.value)}
            placeholder="e.g. Dad, Dani"
            type="text"
            value={label}
          />
        </label>

        {error ? (
          <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        ) : null}

        <button
          className="mt-6 w-full rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isRequesting || label.trim().length === 0}
          onClick={onRequestLocation}
          type="button"
        >
          {isRequesting ? "Requesting location..." : "Allow location & join map"}
        </button>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          Your browser will ask for permission. Location is only shared while
          this tab stays open.
        </p>
      </div>
    </div>
  );
}
