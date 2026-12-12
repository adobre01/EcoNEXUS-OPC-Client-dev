import { useState, useRef } from 'react';
import { Subscription, JsonMqttPublishRequest, JsonMqttTopicEntry } from '../types/index';
import './MqttJsonPublisher.css';

interface ConfiguredTopic extends JsonMqttTopicEntry {
  status: 'draft' | 'sent';
}

interface MqttJsonPublisherProps {
  subscriptions: Subscription[];
  onSendConfig: (config: JsonMqttPublishRequest) => void;
  isLoading: boolean;
}

type TopicMode = 'uns' | 'custom';

let counter = 0;
const genId = () => `json-topic-${Date.now()}-${++counter}`;

const EXAMPLE_PAYLOAD = JSON.stringify(
  {
    tagId: 'ns=2;s=Channel1.PLC2.FlowRate_Pump1',
    tagName: 'FlowRate_Pump1',
    serverId: 'sim-plc1',
    value: 42.7,
    timestamp: '2026-06-26T10:15:30.000Z',
    quality: 'Good',
  },
  null,
  2
);

export function MqttJsonPublisher({ subscriptions, onSendConfig, isLoading }: MqttJsonPublisherProps) {
  const [brokerUrl, setBrokerUrl] = useState('localhost');
  const [brokerPort, setBrokerPort] = useState('1883');
  const [clientId, setClientId] = useState('econexus-json-gw');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showCredentials, setShowCredentials] = useState(false);

  const [topicMode, setTopicMode] = useState<TopicMode>('uns');
  const [enterprise, setEnterprise] = useState('Aquatim');
  const [site, setSite] = useState('');
  const [area, setArea] = useState('');
  const [device, setDevice] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [qos, setQos] = useState<0 | 1 | 2>(0);
  const [retain, setRetain] = useState(false);

  const [selectedTagIds, setSelectedTagIds] = useState<Set<string>>(new Set());
  const [configuredTopics, setConfiguredTopics] = useState<ConfiguredTopic[]>([]);

  const serverGroups = Object.entries(
    subscriptions.reduce((acc, sub) => {
      const key = sub.serverId ?? 'default';
      if (!acc[key]) acc[key] = { serverName: sub.serverName ?? key, tags: [] };
      acc[key].tags.push(sub);
      return acc;
    }, {} as Record<string, { serverName: string; tags: Subscription[] }>)
  );

  const resolvedTopic = (() => {
    if (topicMode === 'custom') return customTopic.trim();
    const parts = [enterprise, site, area, device].map(s => s.trim()).filter(Boolean);
    return parts.length > 0 ? `${parts.join('/')}/{tagName}` : '';
  })();

  const toggleTag = (tagId: string) => {
    setSelectedTagIds(prev => {
      const next = new Set(prev);
      next.has(tagId) ? next.delete(tagId) : next.add(tagId);
      return next;
    });
  };

  const toggleServerGroup = (tags: Subscription[]) => {
    const tagIds = tags.map(t => t.tagId);
    const allSelected = tagIds.every(id => selectedTagIds.has(id));
    setSelectedTagIds(prev => {
      const next = new Set(prev);
      allSelected
        ? tagIds.forEach(id => next.delete(id))
        : tagIds.forEach(id => next.add(id));
      return next;
    });
  };

  const canAdd = resolvedTopic.length > 0 && selectedTagIds.size > 0;

  const handleAddTopic = () => {
    if (!canAdd) return;
    setConfiguredTopics(prev => [
      ...prev,
      {
        id: genId(),
        topicTemplate: resolvedTopic,
        selectedTagIds: Array.from(selectedTagIds),
        qos,
        retain,
        status: 'draft',
      },
    ]);
    setSelectedTagIds(new Set());
    if (topicMode === 'uns') setDevice('');
    else setCustomTopic('');
  };

  const removeTopic = (id: string) => setConfiguredTopics(prev => prev.filter(t => t.id !== id));

  const draftTopics = configuredTopics.filter(t => t.status === 'draft');

  const handleSend = () => {
    if (draftTopics.length === 0) return;
    onSendConfig({
      broker: {
        url: brokerUrl.trim(),
        port: parseInt(brokerPort) || 1883,
        clientId: clientId.trim(),
        username: username || undefined,
        password: password || undefined,
      },
      topics: draftTopics.map(({ id, topicTemplate, selectedTagIds, qos, retain }) => ({
        id,
        topicTemplate,
        selectedTagIds,
        qos,
        retain,
      })),
    });
    setConfiguredTopics(prev => prev.map(t => t.status === 'draft' ? { ...t, status: 'sent' } : t));
  };

  if (subscriptions.length === 0) {
    return (
      <div className="mqj">
        <div className="mqj-header">
          <h2>MQTT JSON Publisher</h2>
        </div>
        <div className="mqj-empty">
          <p>No subscribed tags. Subscribe to tags in the OPC UA tab first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mqj">
      <div className="mqj-header">
        <div>
          <h2>MQTT JSON Publisher</h2>
          <p className="mqj-subtitle">Publish OPC UA tag values as plain JSON to an MQTT broker</p>
        </div>
      </div>

      <div className="mqj-broker-section">
        <div className="mqj-section-label">MQTT Broker</div>
        <div className="mqj-broker-row">
          <div className="mqj-field">
            <label>Host</label>
            <input value={brokerUrl} onChange={e => setBrokerUrl(e.target.value)} placeholder="localhost" />
          </div>
          <div className="mqj-field mqj-field--narrow">
            <label>Port</label>
            <input value={brokerPort} onChange={e => setBrokerPort(e.target.value)} placeholder="1883" />
          </div>
          <div className="mqj-field">
            <label>Client ID</label>
            <input value={clientId} onChange={e => setClientId(e.target.value)} placeholder="econexus-json-gw" />
          </div>
          <button className="mqj-creds-toggle" onClick={() => setShowCredentials(v => !v)}>
            {showCredentials ? '▲' : '▼'} Authentication
          </button>
        </div>
        {showCredentials && (
          <div className="mqj-broker-row mqj-broker-row--creds">
            <div className="mqj-field">
              <label>Username</label>
              <input value={username} onChange={e => setUsername(e.target.value)} placeholder="optional" />
            </div>
            <div className="mqj-field">
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="optional" />
            </div>
          </div>
        )}
      </div>

      <div className="mqj-main">
        <div className="mqj-tags-panel">
          <div className="mqj-panel-title">
            Subscribed Tags
            {selectedTagIds.size > 0 && (
              <span className="mqj-badge">{selectedTagIds.size} selected</span>
            )}
          </div>
          <div className="mqj-tags-scroll">
            {serverGroups.map(([serverId, { serverName, tags }]) => {
              const tagIds = tags.map(t => t.tagId);
              const selectedCount = tagIds.filter(id => selectedTagIds.has(id)).length;
              const allSelected = selectedCount === tagIds.length && tagIds.length > 0;
              const someSelected = selectedCount > 0 && !allSelected;
              return (
                <div key={serverId} className="mqj-server-group">
                  <div className="mqj-server-header">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(el) => { if (el) el.indeterminate = someSelected; }}
                      onChange={() => toggleServerGroup(tags)}
                    />
                    <span className="mqj-server-name">{serverName}</span>
                    <span className="mqj-server-count">{selectedCount}/{tagIds.length}</span>
                  </div>
                  {tags.map(sub => (
                    <div key={sub.tagId} className="mqj-tag-row">
                      <input
                        type="checkbox"
                        id={`jt-${sub.tagId}`}
                        checked={selectedTagIds.has(sub.tagId)}
                        onChange={() => toggleTag(sub.tagId)}
                      />
                      <label htmlFor={`jt-${sub.tagId}`}>
                        <span className="mqj-tag-name">{sub.tagName}</span>
                        {sub.lastValue !== undefined && (
                          <span className="mqj-tag-value">{String(sub.lastValue)}</span>
                        )}
                      </label>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mqj-builder-panel">
          <div className="mqj-panel-title">Topic Configuration</div>

          <div className="mqj-mode-toggle">
            <button
              className={`mqj-mode-btn ${topicMode === 'uns' ? 'active' : ''}`}
              onClick={() => setTopicMode('uns')}
            >
              UNS Hierarchy
            </button>
            <button
              className={`mqj-mode-btn ${topicMode === 'custom' ? 'active' : ''}`}
              onClick={() => setTopicMode('custom')}
            >
              Custom Topic
            </button>
          </div>

          {topicMode === 'uns' ? (
            <div className="mqj-uns-fields">
              <p className="mqj-hint">Structure: Enterprise/Site/Area/Device/&#123;tagName&#125;</p>
              <div className="mqj-field">
                <label>Enterprise</label>
                <input value={enterprise} onChange={e => setEnterprise(e.target.value)} placeholder="e.g.: Aquatim" />
              </div>
              <div className="mqj-field">
                <label>Site</label>
                <input value={site} onChange={e => setSite(e.target.value)} placeholder="e.g.: Station1" />
              </div>
              <div className="mqj-field">
                <label>Area</label>
                <input value={area} onChange={e => setArea(e.target.value)} placeholder="e.g.: Pumping" />
              </div>
              <div className="mqj-field">
                <label>Device</label>
                <input value={device} onChange={e => setDevice(e.target.value)} placeholder="e.g.: PLC2" />
              </div>
            </div>
          ) : (
            <div className="mqj-custom-field">
              <p className="mqj-hint">Available variables: &#123;tagName&#125;, &#123;serverId&#125;</p>
              <div className="mqj-field">
                <label>Topic template</label>
                <input
                  value={customTopic}
                  onChange={e => setCustomTopic(e.target.value)}
                  placeholder="e.g.: opcua/{serverId}/{tagName}"
                />
              </div>
            </div>
          )}

          <div className="mqj-preview-box">
            <span className="mqj-preview-label">Preview topic:</span>
            {resolvedTopic
              ? <code className="mqj-preview-value">{resolvedTopic}</code>
              : <span className="mqj-preview-placeholder">fill in the fields above</span>
            }
          </div>

          <div className="mqj-publish-options">
            <div className="mqj-qos-group">
              <span className="mqj-options-label">QoS:</span>
              {([0, 1, 2] as const).map(q => (
                <label key={q} className="mqj-qos-option">
                  <input type="radio" name="qos" value={q} checked={qos === q} onChange={() => setQos(q)} />
                  {q}
                </label>
              ))}
            </div>
            <label className="mqj-retain-label">
              <input type="checkbox" checked={retain} onChange={e => setRetain(e.target.checked)} />
              Retain
            </label>
          </div>

          <div className="mqj-payload-preview">
            <div className="mqj-preview-label">Example published JSON payload:</div>
            <pre className="mqj-payload-code">{EXAMPLE_PAYLOAD}</pre>
          </div>

          <button className="mqj-add-btn" onClick={handleAddTopic} disabled={!canAdd || isLoading}>
            + Add Topic
          </button>
        </div>
      </div>

      {configuredTopics.length > 0 && (
        <div className="mqj-configured-section">
          <div className="mqj-panel-title">Configured Topics ({configuredTopics.length})</div>
          <div className="mqj-configured-list">
            {configuredTopics.map((t, i) => (
              <div key={t.id} className={`mqj-configured-row mqj-configured-row--${t.status}`}>
                <span className="mqj-row-index">#{i + 1}</span>
                <code className="mqj-row-topic">{t.topicTemplate}</code>
                <span className="mqj-row-tags">{t.selectedTagIds.length} tag(s)</span>
                <span className="mqj-row-qos">QoS {t.qos}</span>
                {t.retain && <span className="mqj-row-retain">retain</span>}
                <span className={`mqj-status-badge mqj-status-badge--${t.status}`}>
                  {t.status === 'sent' ? '✓ Sent' : 'Draft'}
                </span>
                <button className="mqj-remove-btn" onClick={() => removeTopic(t.id)} disabled={isLoading}>✕</button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mqj-footer">
        <span className="mqj-footer-info">
          {draftTopics.length > 0
            ? `${draftTopics.length} topic(s) ready to send`
            : configuredTopics.length > 0
              ? 'All topics have been sent'
              : ''}
        </span>
        <button
          className="mqj-send-btn"
          onClick={handleSend}
          disabled={draftTopics.length === 0 || isLoading}
        >
          {isLoading ? 'Sending...' : `Publish JSON (${draftTopics.length})`}
        </button>
      </div>
    </div>
  );
}
