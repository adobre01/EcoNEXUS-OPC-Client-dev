import React, { useState } from 'react';
import { Subscription, SparkplugPublishRequest } from '../types/index';
import './MqttSparkplugB.css';

interface ConfiguredTopic {
  id: string;
  groupId: string;
  edgeNodeId: string;
  deviceId: string;
  selectedTagIds: string[];
  status: 'draft' | 'sent';
}

interface MqttSparkplugBProps {
  subscriptions: Subscription[];
  onSendConversion: (request: SparkplugPublishRequest) => void;
  isLoading: boolean;
}

let topicCounter = 0;
const generateId = () => `topic-${Date.now()}-${++topicCounter}`;

export const MqttSparkplugB: React.FC<MqttSparkplugBProps> = ({
  subscriptions,
  onSendConversion,
  isLoading,
}) => {
  const [brokerUrl, setBrokerUrl] = useState('localhost');
  const [brokerPort, setBrokerPort] = useState('1883');
  const [clientId, setClientId] = useState('econexus-sparkplug-gw');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showCredentials, setShowCredentials] = useState(false);

  const [formGroupId, setFormGroupId] = useState('Factory1');
  const [formEdgeNodeId, setFormEdgeNodeId] = useState('Node-RED-GW');
  const [formDeviceId, setFormDeviceId] = useState('');
  const [formSelectedTags, setFormSelectedTags] = useState<Set<string>>(new Set());
  const [configuredTopics, setConfiguredTopics] = useState<ConfiguredTopic[]>([]);

  const serverGroups = Object.entries(
    subscriptions.reduce((acc, sub) => {
      const key = sub.serverId ?? 'default';
      if (!acc[key]) acc[key] = { serverName: sub.serverName ?? key, tags: [] };
      acc[key].tags.push(sub);
      return acc;
    }, {} as Record<string, { serverName: string; tags: Subscription[] }>)
  );

  const topicPreview =
    formGroupId.trim() && formEdgeNodeId.trim() && formDeviceId.trim()
      ? `spBv1.0/${formGroupId.trim()}/DDATA/${formEdgeNodeId.trim()}/${formDeviceId.trim()}`
      : '';

  const toggleTag = (tagId: string) => {
    setFormSelectedTags(prev => {
      const next = new Set(prev);
      if (next.has(tagId)) next.delete(tagId); else next.add(tagId);
      return next;
    });
  };

  const toggleServerGroup = (tags: Subscription[]) => {
    const tagIds = tags.map(t => t.tagId);
    const allSelected = tagIds.every(id => formSelectedTags.has(id));
    setFormSelectedTags(prev => {
      const next = new Set(prev);
      if (allSelected) {
        tagIds.forEach(id => next.delete(id));
      } else {
        tagIds.forEach(id => next.add(id));
      }
      return next;
    });
  };

  const handleAddTopic = () => {
    if (!formGroupId.trim() || !formEdgeNodeId.trim() || !formDeviceId.trim() || formSelectedTags.size === 0) return;
    setConfiguredTopics(prev => [...prev, {
      id: generateId(),
      groupId: formGroupId.trim(),
      edgeNodeId: formEdgeNodeId.trim(),
      deviceId: formDeviceId.trim(),
      selectedTagIds: Array.from(formSelectedTags),
      status: 'draft',
    }]);
    setFormSelectedTags(new Set());
    setFormDeviceId('');
  };

  const removeTopic = (id: string) => {
    setConfiguredTopics(prev => prev.filter(t => t.id !== id));
  };

  const handleSend = () => {
    const toSend = configuredTopics.filter(t => t.status === 'draft');
    if (toSend.length === 0) return;
    onSendConversion({
      broker: {
        url: brokerUrl.trim(),
        port: parseInt(brokerPort) || 1883,
        clientId: clientId.trim(),
        username: username || undefined,
        password: password || undefined,
      },
      topics: toSend.map(t => ({
        id: t.id,
        topic: `spBv1.0/${t.groupId}/DDATA/${t.edgeNodeId}/${t.deviceId}`,
        selectedTagIds: t.selectedTagIds,
      })),
    });
    setConfiguredTopics(prev => prev.map(t => t.status === 'draft' ? { ...t, status: 'sent' } : t));
  };

  const canAdd = formGroupId.trim() && formEdgeNodeId.trim() && formDeviceId.trim() && formSelectedTags.size > 0;
  const draftCount = configuredTopics.filter(t => t.status === 'draft').length;

  if (subscriptions.length === 0) {
    return (
      <div className="mqtt-sparkplug-b">
        <div className="mqtt-header">
          <h2>MQTT Sparkplug B Configuration</h2>
        </div>
        <div className="no-subscriptions-msg">
          <p>No subscribed tags. Subscribe to tags in the OPC UA tab first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mqtt-sparkplug-b">
      <div className="mqtt-header">
        <h2>MQTT Sparkplug B Configuration</h2>
      </div>

      <div className="mqtt-broker-section">
        <div className="mqtt-panel-title">MQTT Broker</div>
        <div className="mqtt-broker-row">
          <div className="mqtt-field">
            <label className="mqtt-field-label">Host</label>
            <input className="mqtt-field-input" value={brokerUrl} onChange={e => setBrokerUrl(e.target.value)} placeholder="localhost" />
          </div>
          <div className="mqtt-field mqtt-field--narrow">
            <label className="mqtt-field-label">Port</label>
            <input className="mqtt-field-input" value={brokerPort} onChange={e => setBrokerPort(e.target.value)} placeholder="1883" />
          </div>
          <div className="mqtt-field">
            <label className="mqtt-field-label">Client ID</label>
            <input className="mqtt-field-input" value={clientId} onChange={e => setClientId(e.target.value)} placeholder="econexus-sparkplug-gw" />
          </div>
          <button className="mqtt-creds-toggle" onClick={() => setShowCredentials(v => !v)}>
            {showCredentials ? '▲' : '▼'} Authentication
          </button>
        </div>
        {showCredentials && (
          <div className="mqtt-broker-row mqtt-broker-row--creds">
            <div className="mqtt-field">
              <label className="mqtt-field-label">Username</label>
              <input className="mqtt-field-input" value={username} onChange={e => setUsername(e.target.value)} placeholder="optional" />
            </div>
            <div className="mqtt-field">
              <label className="mqtt-field-label">Password</label>
              <input className="mqtt-field-input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="optional" />
            </div>
          </div>
        )}
      </div>

      <div className="mqtt-main">
        {/* STANGA: selectie taguri */}
        <div className="mqtt-tags-panel">
          <div className="mqtt-panel-title">
            Subscribed OPC UA Tags
            {formSelectedTags.size > 0 && (
              <span className="mqtt-panel-selected">{formSelectedTags.size} selected</span>
            )}
          </div>
          <p className="mqtt-tags-hint">Select individually or by server</p>
          <div className="mqtt-tags-scroll">
            {serverGroups.map(([serverId, { serverName, tags }]) => {
              const tagIds = tags.map(t => t.tagId);
              const selectedCount = tagIds.filter(id => formSelectedTags.has(id)).length;
              const allSelected = selectedCount === tagIds.length && tagIds.length > 0;
              const someSelected = selectedCount > 0 && !allSelected;
              return (
                <div key={serverId} className="mqtt-server-group">
                  <div className="mqtt-server-header">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={el => { if (el) el.indeterminate = someSelected; }}
                      onChange={() => toggleServerGroup(tags)}
                    />
                    <span className="mqtt-server-name">{serverName}</span>
                    <span className="mqtt-server-count">{selectedCount}/{tagIds.length}</span>
                  </div>
                  <div className="mqtt-tag-items">
                    {tags.map(sub => (
                      <div key={sub.tagId} className="mqtt-tag-row">
                        <input
                          type="checkbox"
                          id={`mqtttag-${sub.tagId}`}
                          checked={formSelectedTags.has(sub.tagId)}
                          onChange={() => toggleTag(sub.tagId)}
                        />
                        <label htmlFor={`mqtttag-${sub.tagId}`} className="mqtt-tag-label">
                          <span className="mqtt-tag-name">{sub.tagName}</span>
                          {sub.lastValue !== undefined && (
                            <span className="mqtt-tag-value">
                              {typeof sub.lastValue === 'object'
                                ? JSON.stringify(sub.lastValue)
                                : String(sub.lastValue)}
                            </span>
                          )}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* DREAPTA: constructor topic */}
        <div className="mqtt-builder-panel">
          <div className="mqtt-panel-title">Sparkplug B Topic Configuration</div>
          <div className="mqtt-builder-form">
            <div className="mqtt-field-group">
              <div className="mqtt-field">
                <label className="mqtt-field-label">Group ID</label>
                <input
                  className="mqtt-field-input"
                  type="text"
                  value={formGroupId}
                  onChange={e => setFormGroupId(e.target.value)}
                  placeholder="e.g.: Factory1"
                />
              </div>
              <div className="mqtt-field">
                <label className="mqtt-field-label">Edge Node ID</label>
                <input
                  className="mqtt-field-input"
                  type="text"
                  value={formEdgeNodeId}
                  onChange={e => setFormEdgeNodeId(e.target.value)}
                  placeholder="e.g.: Node-RED-GW"
                />
              </div>
              <div className="mqtt-field">
                <label className="mqtt-field-label">Device ID</label>
                <input
                  className="mqtt-field-input"
                  type="text"
                  value={formDeviceId}
                  onChange={e => setFormDeviceId(e.target.value)}
                  placeholder="e.g.: PLC2"
                />
              </div>
            </div>

            <div className="mqtt-preview-box">
              <span className="mqtt-preview-label">Topic preview:</span>
              {topicPreview
                ? <code className="mqtt-preview-value">{topicPreview}</code>
                : <span className="mqtt-preview-placeholder">spBv1.0/ ... fill in the fields above</span>
              }
            </div>

            {formSelectedTags.size > 0 && (
              <div className="mqtt-selection-summary">
                <span className="summary-active">{formSelectedTags.size} tag(s) selected</span>
              </div>
            )}

            <button
              className="mqtt-add-btn"
              onClick={handleAddTopic}
              disabled={!canAdd || isLoading}
            >
              + Add Topic
            </button>
          </div>
        </div>
      </div>

      {/* TOPICURI CONFIGURATE */}
      {configuredTopics.length > 0 && (
        <div className="mqtt-configured-section">
          <div className="mqtt-panel-title">Configured Topics ({configuredTopics.length})</div>
          <div className="mqtt-configured-list">
            {configuredTopics.map((t, i) => {
              const fullTopic = `spBv1.0/${t.groupId}/DDATA/${t.edgeNodeId}/${t.deviceId}`;
              return (
                <div key={t.id} className={`mqtt-configured-row mqtt-configured-row--${t.status}`}>
                  <span className="mqtt-configured-index">#{i + 1}</span>
                  <code className="mqtt-configured-topic" title={fullTopic}>{fullTopic}</code>
                  <span className="mqtt-configured-tags">{t.selectedTagIds.length} tag(s)</span>
                  <span className={`mqtt-status-badge mqtt-status-badge--${t.status}`}>
                    {t.status === 'sent' ? '✓ Sent' : 'Draft'}
                  </span>
                  <button
                    className="mqtt-remove-btn"
                    onClick={() => removeTopic(t.id)}
                    disabled={isLoading}
                    title="Remove topic"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mqtt-footer">
        <span className="send-info">
          {draftCount > 0
            ? `${draftCount} topic(s) ready to send`
            : configuredTopics.length > 0
              ? 'All topics have been sent'
              : ''}
        </span>
        <button
          className="send-conversion-btn"
          onClick={handleSend}
          disabled={draftCount === 0 || isLoading}
        >
          {isLoading ? 'Sending...' : `Send Topics (${draftCount})`}
        </button>
      </div>
    </div>
  );
};
