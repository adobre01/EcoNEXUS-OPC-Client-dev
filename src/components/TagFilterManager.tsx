import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Subscription } from '../types/index';
import type { FilterStrategy, TagFilterConfigState, TagFilterEntry } from '../types/index';
import type { WebSocketClient } from '../utils/websocketClient';
import './TagFilterManager.css';

interface TagFilterManagerProps {
  subscriptions: Subscription[];
  wsClient: WebSocketClient;
}

const STRATEGY_LABELS: Record<FilterStrategy, string> = {
  none: 'None (no filtering)',
  deadband: 'Deadband',
  rate_limit: 'Rate limit',
  cos: 'Change of state (boolean)',
  delta_percent: 'Delta percent (relative deadband)',
  deadband_rate_limit: 'Deadband + Rate limit',
};

const DEFAULT_PARAMS: Record<FilterStrategy, Record<string, number>> = {
  none: {},
  deadband: { deadband_threshold: 1 },
  rate_limit: { rate_limit_per_sec: 1 },
  cos: {},
  delta_percent: { threshold_percent: 5 },
  deadband_rate_limit: { deadband_threshold: 1, rate_limit_per_sec: 1 },
};

function emptyEntry(): TagFilterEntry {
  return { strategy: 'none', params: {} };
}

function emptyState(): TagFilterConfigState {
  return { defaults: {}, overrides: {} };
}

// Chei ramase dintr-o versiune mai veche a schemei (implicit pe "numeric"/
// "boolean" generic, nu pe tipul OPC UA real). Numele reale de tip OPC UA
// (node-opcua) sunt mereu scrise cu litera mare la inceput (Boolean, Int32,
// Double...), deci aceste doua chei, cu litera mica, nu pot fi niciodata
// un tip real - le eliminam la incarcare, ca sa nu ramana carduri fantoma.
const LEGACY_TYPE_KEYS = ['numeric', 'boolean'];

function stripLegacyDefaults(state: TagFilterConfigState): TagFilterConfigState {
  const defaults = { ...state.defaults };
  LEGACY_TYPE_KEYS.forEach((key) => delete defaults[key]);
  return { ...state, defaults };
}

function ParamFields({
  strategy,
  params,
  onChange,
}: {
  strategy: FilterStrategy;
  params: Record<string, number>;
  onChange: (key: string, value: number) => void;
}) {
  const fields: ReactNode[] = [];

  if (strategy === 'deadband' || strategy === 'deadband_rate_limit') {
    fields.push(
      <label className="tfm-param" key="deadband_threshold">
        Threshold
        <input
          type="number"
          step="0.1"
          value={params.deadband_threshold ?? 1}
          onChange={(e) => onChange('deadband_threshold', Number(e.target.value))}
        />
      </label>
    );
  }
  if (strategy === 'rate_limit' || strategy === 'deadband_rate_limit') {
    fields.push(
      <label className="tfm-param" key="rate_limit_per_sec">
        Max / sec
        <input
          type="number"
          step="0.1"
          min="0.01"
          value={params.rate_limit_per_sec ?? 1}
          onChange={(e) => onChange('rate_limit_per_sec', Number(e.target.value))}
        />
      </label>
    );
  }
  if (strategy === 'delta_percent') {
    fields.push(
      <label className="tfm-param" key="threshold_percent">
        Threshold %
        <input
          type="number"
          step="0.5"
          min="0"
          value={params.threshold_percent ?? 5}
          onChange={(e) => onChange('threshold_percent', Number(e.target.value))}
        />
      </label>
    );
  }

  if (fields.length === 0) return <span className="tfm-noparam">—</span>;
  return <div className="tfm-param-group">{fields}</div>;
}

export function TagFilterManager({ subscriptions, wsClient }: TagFilterManagerProps) {
  const [state, setState] = useState<TagFilterConfigState>(emptyState());
  const [isLoading, setIsLoading] = useState(true);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');

  const [showAddOverride, setShowAddOverride] = useState(false);
  const [pendingTagId, setPendingTagId] = useState('');

  useEffect(() => {
    wsClient.getFilterConfig()
      .then((data) => {
        setState(data && data.defaults ? stripLegacyDefaults(data) : emptyState());
        setIsLoading(false);
      })
      .catch(() => {
        setState(emptyState());
        setIsLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tipurile pt care aratam un card de implicit: unirea dintre tipurile OPC UA
  // chiar prezente printre tagurile abonate acum si cele deja salvate in
  // configuratie (ca sa nu "dispara" un implicit salvat daca momentan nu ai
  // niciun tag abonat de acel tip).
  const typesFromSubscriptions = subscriptions.map((s) => s.dataType).filter((t): t is string => !!t);
  const typesFromSavedDefaults = Object.keys(state.defaults);
  const knownTypes = Array.from(new Set([...typesFromSubscriptions, ...typesFromSavedDefaults])).sort();

  const defaultFor = (typeName: string): TagFilterEntry => state.defaults[typeName] || emptyEntry();

  const updateDefault = (typeName: string, strategy: FilterStrategy) => {
    setState((prev) => ({
      ...prev,
      defaults: { ...prev.defaults, [typeName]: { strategy, params: { ...DEFAULT_PARAMS[strategy] } } },
    }));
    setIsDirty(true);
  };

  const updateDefaultParam = (typeName: string, key: string, value: number) => {
    setState((prev) => {
      const current = prev.defaults[typeName] || emptyEntry();
      return { ...prev, defaults: { ...prev.defaults, [typeName]: { ...current, params: { ...current.params, [key]: value } } } };
    });
    setIsDirty(true);
  };

  const overrideTagIds = Object.keys(state.overrides);
  const availableToAdd = subscriptions.filter((s) => !overrideTagIds.includes(s.tagId));

  const addOverride = () => {
    if (!pendingTagId) return;
    setState((prev) => ({
      ...prev,
      overrides: { ...prev.overrides, [pendingTagId]: { strategy: 'deadband', params: { ...DEFAULT_PARAMS.deadband } } },
    }));
    setPendingTagId('');
    setIsDirty(true);
  };

  const updateOverrideStrategy = (tagId: string, strategy: FilterStrategy) => {
    setState((prev) => ({
      ...prev,
      overrides: { ...prev.overrides, [tagId]: { strategy, params: { ...DEFAULT_PARAMS[strategy] } } },
    }));
    setIsDirty(true);
  };

  const updateOverrideParam = (tagId: string, key: string, value: number) => {
    setState((prev) => ({
      ...prev,
      overrides: { ...prev.overrides, [tagId]: { ...prev.overrides[tagId], params: { ...prev.overrides[tagId].params, [key]: value } } },
    }));
    setIsDirty(true);
  };

  const removeOverride = (tagId: string) => {
    setState((prev) => {
      const next = { ...prev.overrides };
      delete next[tagId];
      return { ...prev, overrides: next };
    });
    setIsDirty(true);
  };

  const tagName = (tagId: string) => subscriptions.find((s) => s.tagId === tagId)?.tagName ?? tagId;

  const handleSave = async () => {
    setSaveStatus('saving');
    setSaveError('');
    try {
      const result = await wsClient.saveFilterConfig(state);
      if (result && result.success === false) {
        setSaveStatus('error');
        setSaveError(result.error || 'Save failed');
        return;
      }
      setSaveStatus('saved');
      setIsDirty(false);
    } catch (err) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Save failed');
    }
  };

  if (isLoading) {
    return <div className="tag-filter-manager"><p>Loading filter configuration...</p></div>;
  }

  return (
    <div className="tag-filter-manager">
      <div className="tfm-header">
        <h2>Tag Filtering (gateway)</h2>
        <p className="tfm-hint">
          Suppresses redundant value changes before they are published over Sparkplug B — reduces traffic
          for every consumer (React, Node-RED dashboard, historian). Applied once, per tag, in the gateway.
        </p>
      </div>

      <div className="tfm-defaults">
        <h3>Defaults by tag type</h3>
        <p className="tfm-hint">
          Applied automatically to every tag of that OPC UA data type (Boolean, Int32, Double, ...) — read directly
          from the server, not guessed — covers the common case, no per-tag setup needed.
        </p>
        {knownTypes.length === 0 ? (
          <p className="tfm-hint">No subscribed tags yet — subscribe to some tags to see their data types here.</p>
        ) : (
          <div className="tfm-defaults-row">
            {knownTypes.map((typeName) => {
              const entry = defaultFor(typeName);
              return (
                <div className="tfm-default-card" key={typeName}>
                  <div className="tfm-default-title">{typeName}</div>
                  <select
                    value={entry.strategy}
                    onChange={(e) => updateDefault(typeName, e.target.value as FilterStrategy)}
                  >
                    {(Object.keys(STRATEGY_LABELS) as FilterStrategy[]).map((s) => (
                      <option key={s} value={s}>{STRATEGY_LABELS[s]}</option>
                    ))}
                  </select>
                  <ParamFields
                    strategy={entry.strategy}
                    params={entry.params}
                    onChange={(k, v) => updateDefaultParam(typeName, k, v)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="tfm-overrides-box">
        <button type="button" className="tfm-overrides-toggle" onClick={() => setShowAddOverride((v) => !v)}>
          {showAddOverride ? '▾' : '▸'} Exceptions for specific tags {overrideTagIds.length > 0 ? `(${overrideTagIds.length})` : ''}
        </button>

        {showAddOverride && (
          <div className="tfm-overrides-content">
            <p className="tfm-hint">
              Only tags that need different behavior than their type default. Pick a tag below to add one.
            </p>

            {overrideTagIds.length > 0 && (
              <table className="tfm-table">
                <thead>
                  <tr>
                    <th>Tag</th>
                    <th>Strategy</th>
                    <th>Parameters</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {overrideTagIds.map((tagId) => {
                    const entry = state.overrides[tagId];
                    return (
                      <tr key={tagId}>
                        <td className="tfm-tagname">{tagName(tagId)}</td>
                        <td>
                          <select
                            value={entry.strategy}
                            onChange={(e) => updateOverrideStrategy(tagId, e.target.value as FilterStrategy)}
                          >
                            {(Object.keys(STRATEGY_LABELS) as FilterStrategy[]).map((s) => (
                              <option key={s} value={s}>{STRATEGY_LABELS[s]}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <ParamFields
                            strategy={entry.strategy}
                            params={entry.params}
                            onChange={(k, v) => updateOverrideParam(tagId, k, v)}
                          />
                        </td>
                        <td>
                          <button type="button" className="tfm-remove" onClick={() => removeOverride(tagId)} title="Revert to default">×</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            <div className="tfm-add-row">
              <select value={pendingTagId} onChange={(e) => setPendingTagId(e.target.value)}>
                <option value="">— choose a subscribed tag —</option>
                {availableToAdd.map((s) => (
                  <option key={s.tagId} value={s.tagId}>{s.tagName}</option>
                ))}
              </select>
              <button type="button" onClick={addOverride} disabled={!pendingTagId}>+ Add exception</button>
            </div>
            {availableToAdd.length === 0 && subscriptions.length > 0 && (
              <p className="tfm-hint">All subscribed tags already have an exception.</p>
            )}
          </div>
        )}
      </div>

      <div className="tfm-footer">
        <button type="button" onClick={handleSave} disabled={!isDirty || saveStatus === 'saving'}>
          {saveStatus === 'saving' ? 'Saving...' : 'Save filter configuration'}
        </button>
        {saveStatus === 'saved' && <span className="tfm-save-ok">Saved.</span>}
        {saveStatus === 'error' && <span className="tfm-save-error">Error: {saveError}</span>}
      </div>
    </div>
  );
}
