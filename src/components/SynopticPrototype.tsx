import { useEffect, useRef, useState } from 'react';
import { Subscription } from '../types/index';
import type { SynopticInstancePayload, EquipmentRecord } from '../types/index';
import type { WebSocketClient } from '../utils/websocketClient';
import './SynopticPrototype.css';

interface SynopticPrototypeProps {
  subscriptions: Subscription[];
  wsClient: WebSocketClient;
  sparkplugTagIds: Set<string>;
}

type SymbolType = 'pump' | 'valve' | 'tank' | 'pipe';

interface ValueBinding {
  id: string;
  label: string;
  tagId: string | null;
}

interface AlarmBinding {
  id: string;
  label: string;
  tagId: string | null;
}

interface TemplateInstance {
  id: string;
  name: string;
  symbolType: SymbolType;
  position: { x: number; y: number };
  dimension: { width: number; height: number };
  alarms: AlarmBinding[];
  valueBindings: ValueBinding[];
  colorMap: { on: string; off: string };
}

const CANVAS_W = 800;
const CANVAS_H = 460;

const DEFAULT_SIZE: Record<SymbolType, { width: number; height: number }> = {
  pump: { width: 130, height: 80 },
  valve: { width: 36, height: 36 },
  tank: { width: 80, height: 120 },
  pipe: { width: 140, height: 20 },
};

const NAME_PREFIX: Record<SymbolType, string> = {
  pump: 'Pump',
  valve: 'Valve',
  tank: 'Tank',
  pipe: 'Pipe',
};

const DEFAULT_COLORS: Record<SymbolType, { on: string; off: string }> = {
  pump: { on: '#22c55e', off: '#d9dde3' },
  valve: { on: '#22c55e', off: '#f59e0b' },
  tank: { on: '#2f855a', off: '#9ca3af' },
  pipe: { on: '#2f6fd1', off: '#2f6fd1' },
};

let bindingSeq = 0;
function nextBindingId(): string {
  bindingSeq += 1;
  return `vb-${Date.now()}-${bindingSeq}`;
}

function isOn(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value > 0;
  if (typeof value === 'string') return value === '1' || value.toLowerCase() === 'true' || value.toLowerCase() === 'on';
  return false;
}

function formatValue(v: unknown): string {
  if (v === undefined || v === null) return '—';
  if (typeof v === 'boolean') return v ? 'ON' : 'OFF';
  if (typeof v === 'number') return v.toFixed(2);
  return String(v);
}

function newInstance(symbolType: SymbolType, index: number): TemplateInstance {
  return {
    id: `${symbolType}-${Date.now()}-${index}`,
    name: `${NAME_PREFIX[symbolType]}${index + 1}`,
    symbolType,
    position: { x: 60 + (index % 5) * 90, y: 60 + Math.floor(index / 5) * 90 },
    dimension: DEFAULT_SIZE[symbolType],
    alarms: [],
    valueBindings: [],
    colorMap: DEFAULT_COLORS[symbolType],
  };
}

function fromPayload(p: SynopticInstancePayload, index: number): TemplateInstance {
  const symbolType: SymbolType = (Object.keys(DEFAULT_COLORS) as SymbolType[]).includes(p.symbolType as SymbolType)
    ? (p.symbolType as SymbolType)
    : 'pump';
  return {
    id: `restored-${index}-${Date.now()}`,
    name: p.name,
    symbolType,
    position: p.position,
    dimension: p.dimension,
    alarms: (p.alarms || []).map((a) => ({ id: nextBindingId(), label: a.label, tagId: a.tagId })),
    valueBindings: (p.valueBindings || []).map((b) => ({ id: nextBindingId(), label: b.label, tagId: b.tagId })),
    colorMap: DEFAULT_COLORS[symbolType],
  };
}

function PumpSymbol({ w, h }: { w: number; h: number }) {
  const r = h / 2 - 4;
  const cx = r + 6;
  const cy = h * 0.42;
  const bladeR = r * 0.72;
  const blades = [0, 60, 120, 180, 240, 300].map((angle) => (
    <path
      key={angle}
      d={`M ${cx} ${cy} C ${cx + bladeR * 0.15} ${cy - bladeR * 0.3} ${cx + bladeR * 0.75} ${cy - bladeR * 0.55} ${cx + bladeR} ${cy - bladeR * 0.1} C ${cx + bladeR * 0.55} ${cy - bladeR * 0.05} ${cx + bladeR * 0.2} ${cy - bladeR * 0.05} ${cx} ${cy} Z`}
      fill="#374151"
      transform={`rotate(${angle} ${cx} ${cy})`}
    />
  ));
  const legTopY = cy + r * 0.62;
  const legSpread = r * 0.55;
  return (
    <g>
      {/* picioare de sustinere */}
      <polygon points={`${cx - legSpread},${legTopY} ${cx - legSpread * 0.55},${legTopY} ${cx - legSpread * 0.4},${h} ${cx - legSpread * 1.1},${h}`} fill="#6b7280" stroke="#374151" strokeWidth={1} />
      <polygon points={`${cx + legSpread * 0.55},${legTopY} ${cx + legSpread},${legTopY} ${cx + legSpread * 1.1},${h} ${cx + legSpread * 0.4},${h}`} fill="#6b7280" stroke="#374151" strokeWidth={1} />
      {/* tub de evacuare */}
      <rect x={cx + r * 0.65} y={cy - r * 0.42} width={w - (cx + r * 0.65) - r * 0.18} height={r * 0.84} fill="#9ca3af" stroke="#4b5563" strokeWidth={1.5} />
      <rect x={w - r * 0.32} y={cy - r * 0.58} width={r * 0.3} height={r * 1.16} rx={2} fill="#6b7280" stroke="#374151" strokeWidth={1.5} />
      {/* carcasa ventilator */}
      <circle cx={cx} cy={cy} r={r} fill="#111827" stroke="#000000" strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={bladeR} fill="#9ca3af" />
      {blades}
      <circle cx={cx} cy={cy} r={bladeR * 0.18} fill="#4b5563" />
    </g>
  );
}

// Filtru CSS generic pentru avarie: transforma orice paleta de culori a unui
// simbol (indiferent de tip) intr-o varianta rosie, fara sa fie nevoie sa
// stim / duplicam culorile interne ale fiecarui simbol in parte. Se aplica
// pe grupul care contine DOAR grafica echipamentului (nu eticheta/valorile).
const ALARM_FILTER = 'grayscale(1) sepia(1) hue-rotate(-50deg) saturate(6) brightness(0.9)';

function ValveSymbol({ w, h, fill, statusLabel }: { w: number; h: number; fill: string; statusLabel: string }) {
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) / 2 - 2;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={fill} stroke="#1f2937" strokeWidth={2} />
      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" className="synoptic-proto-valve-letter">
        {statusLabel}
      </text>
    </g>
  );
}

function TankSymbol({ w, h, fill }: { w: number; h: number; fill: string }) {
  const capH = h * 0.14;
  return (
    <g>
      <rect x={0} y={capH} width={w} height={h - capH * 2} fill={fill} stroke="#1f2937" strokeWidth={2} />
      <ellipse cx={w / 2} cy={capH} rx={w / 2} ry={capH} fill={fill} stroke="#1f2937" strokeWidth={2} />
      <ellipse cx={w / 2} cy={h - capH} rx={w / 2} ry={capH} fill={fill} stroke="#1f2937" strokeWidth={2} />
      <rect x={w * 0.16} y={capH + 4} width={w * 0.16} height={h - capH * 2 - 8} rx={w * 0.08} fill="#ffffff" opacity={0.3} />
      <ellipse cx={w / 2} cy={capH} rx={w * 0.42} ry={capH * 0.55} fill="#ffffff" opacity={0.25} />
    </g>
  );
}

function PipeSymbol({ w, h }: { w: number; h: number }) {
  return <rect x={0} y={0} width={w} height={h} rx={h / 2} fill={DEFAULT_COLORS.pipe.on} stroke="#1e3a8a" strokeWidth={1.5} />;
}

export function SynopticPrototype({ subscriptions, wsClient, sparkplugTagIds }: SynopticPrototypeProps) {
  const bindableSubscriptions = subscriptions.filter((s) => sparkplugTagIds.has(s.tagId));
  const [instances, setInstances] = useState<TemplateInstance[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<{ sentAt: string; instances: unknown[] } | null>(null);
  const [sendStatus, setSendStatus] = useState<{ state: 'idle' | 'sending' | 'ok' | 'error'; message?: string }>({ state: 'idle' });
  const [equipmentMetadata, setEquipmentMetadata] = useState<EquipmentRecord[]>([]);
  const [pidViewerUrl, setPidViewerUrl] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragState = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);

  // Inchidem bucla: la deschiderea paginii, reconstruim sinopticul din ce a
  // fost deja publicat prin Sparkplug B, in loc sa pornim mereu de la un
  // canvas gol - altfel structura exista doar in tab-ul de browser care a
  // publicat-o ultima data.
  useEffect(() => {
    wsClient.getSynoptic()
      .then((res) => {
        if (res && res.success && Array.isArray(res.instances) && res.instances.length > 0) {
          setInstances(res.instances.map((p, i) => fromPayload(p, i)));
        }
      })
      .catch(() => {
        // esec silentios - ramane canvas-ul gol, ca inainte de aceasta functionalitate
      });
    wsClient.getMetadata()
      .then((records) => setEquipmentMetadata(Array.isArray(records) ? records : []))
      .catch(() => {
        // esec silentios - pur si simplu nu vom putea afisa legaturile P&ID
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Un tag e legat de un P&ID daca apartine (ca tagId principal sau prin
  // tagMapping) unui echipament care are un document P&ID incarcat.
  const pidUrlForTag = (tagId: string | null): string | null => {
    if (!tagId) return null;
    for (const record of equipmentMetadata) {
      const belongs = record.tagId === tagId || Object.values(record.tagMapping || {}).includes(tagId);
      if (belongs && record.general?.pidDocumentUrl) return record.general.pidDocumentUrl;
    }
    return null;
  };

  const pidUrlForInstance = (inst: TemplateInstance): string | null => {
    for (const a of inst.alarms) {
      const url = pidUrlForTag(a.tagId);
      if (url) return url;
    }
    for (const b of inst.valueBindings) {
      const url = pidUrlForTag(b.tagId);
      if (url) return url;
    }
    return null;
  };

  const isInstanceInAlarm = (inst: TemplateInstance): boolean =>
    inst.alarms.some((a) => {
      const sub = subscriptions.find((s) => s.tagId === a.tagId);
      return sub ? isOn(sub.lastValue) : false;
    });

  const selected = instances.find((i) => i.id === selectedId) ?? null;

  const toSvgPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const addSymbol = (type: SymbolType) => {
    setInstances((prev) => [...prev, newInstance(type, prev.length)]);
  };

  const removeSelected = () => {
    if (!selectedId) return;
    setInstances((prev) => prev.filter((i) => i.id !== selectedId));
    setSelectedId(null);
  };

  const startDrag = (e: React.MouseEvent, inst: TemplateInstance) => {
    const p = toSvgPoint(e.clientX, e.clientY);
    dragState.current = { id: inst.id, dx: p.x - inst.position.x, dy: p.y - inst.position.y, moved: false };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    const drag = dragState.current;
    if (!drag) return;
    drag.moved = true;
    const p = toSvgPoint(e.clientX, e.clientY);
    setInstances((prev) =>
      prev.map((inst) => {
        if (inst.id !== drag.id) return inst;
        const x = Math.min(CANVAS_W - inst.dimension.width, Math.max(0, p.x - drag.dx));
        const y = Math.min(CANVAS_H - inst.dimension.height, Math.max(0, p.y - drag.dy));
        return { ...inst, position: { x, y } };
      })
    );
  };

  const endDrag = () => {
    const drag = dragState.current;
    if (drag && !drag.moved) setSelectedId(drag.id);
    dragState.current = null;
  };

  const updateSelected = (patch: Partial<TemplateInstance>) => {
    if (!selectedId) return;
    setInstances((prev) => prev.map((i) => (i.id === selectedId ? { ...i, ...patch } : i)));
  };

  const addAlarm = () => {
    if (!selected) return;
    const alarm: AlarmBinding = { id: nextBindingId(), label: `Alarm${selected.alarms.length + 1}`, tagId: null };
    updateSelected({ alarms: [...selected.alarms, alarm] });
  };

  const updateAlarm = (alarmId: string, patch: Partial<AlarmBinding>) => {
    if (!selected) return;
    updateSelected({
      alarms: selected.alarms.map((a) => (a.id === alarmId ? { ...a, ...patch } : a)),
    });
  };

  const removeAlarm = (alarmId: string) => {
    if (!selected) return;
    updateSelected({ alarms: selected.alarms.filter((a) => a.id !== alarmId) });
  };

  const addValueBinding = () => {
    if (!selected) return;
    const binding: ValueBinding = { id: nextBindingId(), label: `Tag${selected.valueBindings.length + 1}`, tagId: null };
    updateSelected({ valueBindings: [...selected.valueBindings, binding] });
  };

  const updateValueBinding = (bindingId: string, patch: Partial<ValueBinding>) => {
    if (!selected) return;
    updateSelected({
      valueBindings: selected.valueBindings.map((b) => (b.id === bindingId ? { ...b, ...patch } : b)),
    });
  };

  const removeValueBinding = (bindingId: string) => {
    if (!selected) return;
    updateSelected({ valueBindings: selected.valueBindings.filter((b) => b.id !== bindingId) });
  };

  const buildPayload = () => {
    return instances.map((inst) => {
      return {
        name: inst.name,
        symbolType: inst.symbolType,
        position: inst.position,
        dimension: inst.dimension,
        alarms: inst.alarms.map((a) => {
          const sub = subscriptions.find((s) => s.tagId === a.tagId);
          return { label: a.label, tagId: a.tagId, value: sub?.lastValue ?? null };
        }),
        valueBindings: inst.valueBindings.map((b) => {
          const sub = subscriptions.find((s) => s.tagId === b.tagId);
          return { label: b.label, tagId: b.tagId, value: sub?.lastValue ?? null };
        }),
      };
    });
  };

  const sendPayload = async () => {
    const payload = buildPayload();
    setLastPayload({ sentAt: new Date().toLocaleTimeString('en-US'), instances: payload });
    setSendStatus({ state: 'sending' });
    try {
      await wsClient.sendSynopticPublish(payload);
      setSendStatus({ state: 'ok', message: 'Published via Sparkplug B.' });
    } catch (err) {
      setSendStatus({ state: 'error', message: err instanceof Error ? err.message : 'Unknown error' });
    }
  };

  return (
    <div className="synoptic-proto">
      <div className="synoptic-proto-header">
        <h2>Synoptic — prototype (structured, multi-equipment schema)</h2>
      </div>

      <div className="synoptic-proto-controls">
        <label>Add:</label>
        <button type="button" onClick={() => addSymbol('pump')}>+ Pump</button>
        {/* Valve/Tank/Pipe hidden for now — testing only the pump until it looks right */}
      </div>

      <div className="synoptic-proto-body">
        <svg
          ref={svgRef}
          className="synoptic-proto-canvas"
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          onMouseMove={onMouseMove}
          onMouseUp={endDrag}
          onMouseLeave={endDrag}
        >
          <defs>
            <pattern id="synoptic-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--synoptic-grid-line, #e5e7eb)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width={CANVAS_W} height={CANVAS_H} fill="url(#synoptic-grid)" />

          {instances
            .filter((i) => i.symbolType === 'pipe')
            .map((inst) => {
              const { x, y } = inst.position;
              const { width: w, height: h } = inst.dimension;
              return (
                <g
                  key={inst.id}
                  transform={`translate(${x},${y})`}
                  onMouseDown={(e) => startDrag(e, inst)}
                  className={`synoptic-proto-symbol${inst.id === selectedId ? ' is-selected' : ''}`}
                >
                  <PipeSymbol w={w} h={h} />
                </g>
              );
            })}

          {instances
            .filter((i) => i.symbolType !== 'pipe')
            .map((inst) => {
              const alarm = isInstanceInAlarm(inst);
              const fill = alarm ? inst.colorMap.on : inst.colorMap.off;
              const { x, y } = inst.position;
              const { width: w, height: h } = inst.dimension;
              const rows = inst.valueBindings.map((b) => ({
                label: b.label,
                sub: subscriptions.find((s) => s.tagId === b.tagId),
              }));
              const pidUrl = pidUrlForInstance(inst);
              return (
                <g
                  key={inst.id}
                  transform={`translate(${x},${y})`}
                  onMouseDown={(e) => startDrag(e, inst)}
                  onDoubleClick={() => { if (pidUrl) setPidViewerUrl(pidUrl); }}
                  className={`synoptic-proto-symbol${inst.id === selectedId ? ' is-selected' : ''}`}
                  style={pidUrl ? { cursor: 'pointer' } : undefined}
                >
                  {pidUrl && <title>Double-click to view P&amp;ID</title>}
                  <g style={alarm ? { filter: ALARM_FILTER } : undefined}>
                    {inst.symbolType === 'pump' && <PumpSymbol w={w} h={h} />}
                    {inst.symbolType === 'valve' && (
                      <ValveSymbol w={w} h={h} fill={fill} statusLabel={alarm ? 'D' : 'I'} />
                    )}
                    {inst.symbolType === 'tank' && <TankSymbol w={w} h={h} fill={fill} />}
                  </g>
                  <text x={w / 2} y={-8} textAnchor="middle" className="synoptic-proto-symbol-label">{inst.name}</text>
                  {rows.map((row, idx) => (
                    <g key={idx} transform={`translate(0, ${h + 6 + idx * 22})`}>
                      <rect x={w / 2 - 34} y={0} width={68} height={18} rx={3} className="synoptic-proto-symbol-display" />
                      <text x={w / 2} y={13} textAnchor="middle" className="synoptic-proto-symbol-value">
                        {row.label}: {formatValue(row.sub?.lastValue)}
                      </text>
                    </g>
                  ))}
                </g>
              );
            })}
        </svg>

        <div className="synoptic-proto-sidepanel">
          {selected ? (
            <>
              <div className="synoptic-proto-sidepanel-title">Selected equipment</div>
              <label>Name</label>
              <input type="text" value={selected.name} onChange={(e) => updateSelected({ name: e.target.value })} />

              {selected.symbolType !== 'pipe' && (
                <>
                  <div className="synoptic-proto-vb-header">
                    <label>Alarms</label>
                    <button type="button" className="synoptic-proto-vb-add" onClick={addAlarm}>+ Add alarm</button>
                  </div>
                  {selected.alarms.length === 0 && (
                    <div className="synoptic-proto-vb-empty">No alarms — the equipment turns red when any bound alarm tag is true.</div>
                  )}
                  {selected.alarms.map((a) => (
                    <div key={a.id} className="synoptic-proto-vb-row">
                      <input
                        type="text"
                        className="synoptic-proto-vb-label"
                        value={a.label}
                        onChange={(e) => updateAlarm(a.id, { label: e.target.value })}
                      />
                      <select value={a.tagId ?? ''} onChange={(e) => updateAlarm(a.id, { tagId: e.target.value || null })}>
                        <option value="">— tag —</option>
                        {bindableSubscriptions.map((s) => (
                          <option key={s.tagId} value={s.tagId}>{s.tagName}</option>
                        ))}
                      </select>
                      <button type="button" className="synoptic-proto-vb-remove" onClick={() => removeAlarm(a.id)}>×</button>
                    </div>
                  ))}
                  {bindableSubscriptions.length === 0 && (
                    <div className="synoptic-proto-vb-empty">
                      No tags available — send a configuration from the MQTT Sparkplug B tab first; only tags included in that topic appear here.
                    </div>
                  )}

                  <div className="synoptic-proto-vb-header">
                    <label>Additional tags</label>
                    <button type="button" className="synoptic-proto-vb-add" onClick={addValueBinding}>+ Add tag</button>
                  </div>
                  {selected.valueBindings.length === 0 && (
                    <div className="synoptic-proto-vb-empty">No additional tags — useful for current, power, speed, etc.</div>
                  )}
                  {selected.valueBindings.map((b) => (
                    <div key={b.id} className="synoptic-proto-vb-row">
                      <input
                        type="text"
                        className="synoptic-proto-vb-label"
                        value={b.label}
                        onChange={(e) => updateValueBinding(b.id, { label: e.target.value })}
                      />
                      <select value={b.tagId ?? ''} onChange={(e) => updateValueBinding(b.id, { tagId: e.target.value || null })}>
                        <option value="">— tag —</option>
                        {bindableSubscriptions.map((s) => (
                          <option key={s.tagId} value={s.tagId}>{s.tagName}</option>
                        ))}
                      </select>
                      <button type="button" className="synoptic-proto-vb-remove" onClick={() => removeValueBinding(b.id)}>×</button>
                    </div>
                  ))}
                </>
              )}

              <div className="synoptic-proto-dimrow">
                <div>
                  <label>Width</label>
                  <input
                    type="number"
                    min={20}
                    max={300}
                    value={selected.dimension.width}
                    onChange={(e) => updateSelected({ dimension: { ...selected.dimension, width: Number(e.target.value) } })}
                  />
                </div>
                <div>
                  <label>Height</label>
                  <input
                    type="number"
                    min={20}
                    max={300}
                    value={selected.dimension.height}
                    onChange={(e) => updateSelected({ dimension: { ...selected.dimension, height: Number(e.target.value) } })}
                  />
                </div>
              </div>

              <button type="button" className="synoptic-proto-delete" onClick={removeSelected}>Delete equipment</button>
            </>
          ) : (
            <div className="synoptic-proto-sidepanel-empty">
              Add an equipment from the palette or click an existing one on the canvas to bind tags.
            </div>
          )}
        </div>
      </div>

      <div className="synoptic-proto-send">
        <button type="button" onClick={sendPayload} disabled={instances.length === 0 || sendStatus.state === 'sending'}>
          {sendStatus.state === 'sending'
            ? 'Sending...'
            : `Send payload (${instances.length} item${instances.length === 1 ? '' : 's'})`}
        </button>
        {sendStatus.state === 'ok' && <span className="synoptic-proto-send-ok">{sendStatus.message}</span>}
        {sendStatus.state === 'error' && <span className="synoptic-proto-send-error">Error: {sendStatus.message}</span>}
        {sendStatus.state === 'idle' && (
          <span className="synoptic-proto-send-hint">
            Publishes to the current Sparkplug B topic as "Synoptic/name" metrics, with position/dimension/tag bindings
            attached as properties (PropertySet) — requires an MQTT session already started from the Sparkplug B tab.
          </span>
        )}
      </div>

      {lastPayload && (
        <div className="synoptic-proto-json">
          <div className="synoptic-proto-json-title">Structured payload — ready at {lastPayload.sentAt}</div>
          <pre>{JSON.stringify(lastPayload.instances, null, 2)}</pre>
        </div>
      )}

      {pidViewerUrl && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
          }}
          onClick={() => setPidViewerUrl(null)}
        >
          <div
            style={{ width: '85%', height: '85%', background: '#fff', borderRadius: 6, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 8, background: '#f0f0f0' }}>
              <button type="button" onClick={() => setPidViewerUrl(null)}>Close</button>
            </div>
            <embed src={pidViewerUrl} type="application/pdf" width="100%" height="100%" />
          </div>
        </div>
      )}
    </div>
  );
}
