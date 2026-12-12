import { useState, useEffect, useRef } from 'react';
import { TagBrowser } from './components/TagBrowser';
import { SubscriptionManager } from './components/SubscriptionManager';
import { MqttSparkplugB } from './components/MqttSparkplugB';
import { MqttJsonPublisher } from './components/MqttJsonPublisher';
import { StatsPanel } from './components/StatsPanel';
import { MetadataManager } from './components/MetadataManager';
import { SynopticPrototype } from './components/SynopticPrototype';
import { TagFilterManager } from './components/TagFilterManager';
import { LoginScreen } from './components/LoginScreen';
import { useAuth } from './contexts/AuthContext';
import { WebSocketClient } from './utils/websocketClient';
import { parseTagsToTree } from './utils/tagParser';
import { OpcUaTag, OpcUaServer, Subscription, RawTag } from './types/index';
import type { JsonMqttPublishRequest, SparkplugPublishRequest } from './types/index';
import './App.css';

function App() {
  const { user, token, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [wsClient] = useState(() => new WebSocketClient({
    browse: 'ws://localhost:1880/ws/tags',
    subscribe: 'ws://localhost:1880/ws/tags/subscribe',
    conversion: 'ws://localhost:1880/ws/tags/conversion',
    metadata: 'ws://localhost:1880/ws/tags/metadata'
  }));
  const [tags, setTags] = useState<OpcUaTag[]>([]);
  const [servers, setServers] = useState<OpcUaServer[]>([]);
  const [selectedServerId, setSelectedServerId] = useState<string | null>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [sparkplugTagIds, setSparkplugTagIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'browser' | 'mqtt' | 'mqtt-json' | 'stats' | 'metadata' | 'synoptic' | 'filters' | null>(null);
  const [isSendingConversion, setIsSendingConversion] = useState(false);
  const [isSendingJsonMqtt, setIsSendingJsonMqtt] = useState(false);
  const [totalUpdates, setTotalUpdates] = useState(0);
  const [updatesPerSecond, setUpdatesPerSecond] = useState(0);
  const [sessionStart] = useState(new Date());
  const updatesRef = useRef(0);

  // Redirect operator away from admin-only tabs
  useEffect(() => {
    if (!isAdmin && (activeTab === 'mqtt' || activeTab === 'mqtt-json' || activeTab === 'filters')) {
      setActiveTab(null);
    }
  }, [isAdmin, activeTab]);

  useEffect(() => {
    if (!token) return;
    const initializeConnection = async () => {
      try {
        await wsClient.connect(token);
        setConnectionStatus('connected');

        wsClient.onSubscriptionUpdate((subscription: Subscription) => {
          updatesRef.current += 1;
          setTotalUpdates(updatesRef.current);
          setSubscriptions(prev => {
            const existing = prev.findIndex(s =>
              s.tagId === subscription.tagId &&
              (subscription.serverId ? s.serverId === subscription.serverId : true)
            );
            if (existing >= 0) {
              const updated = [...prev];
              updated[existing] = {
                ...subscription,
                serverName: subscription.serverName ?? updated[existing].serverName,
                updateCount: (updated[existing].updateCount ?? 0) + 1,
              };
              return updated;
            }
            return prev;
          });
        });

        // Sincronizare lista subscriptii — broadcast de la Node-RED catre toti clientii
        wsClient.onSubscriptionListSync((incomingList: Subscription[]) => {
          setSubscriptions(prev => {
            const existingMap = new Map(prev.map(s => [`${s.serverId}:${s.tagId}`, s]));
            return incomingList.map(incoming => {
              const key = `${incoming.serverId}:${incoming.tagId}`;
              const existing = existingMap.get(key);
              return existing
                ? { ...incoming, lastValue: existing.lastValue, timestamp: existing.timestamp, updateCount: existing.updateCount }
                : incoming;
            });
          });
        });

        // Sincronizare lista servere — broadcast cand adminul adauga/sterge un server
        wsClient.onServerListSync((updatedServers: OpcUaServer[]) => {
          setServers(updatedServers);
          setSelectedServerId(prev => {
            if (prev && !updatedServers.find(s => s.id === prev)) {
              // Serverul curent a fost sters de admin — switch la primul disponibil
              const first = updatedServers[0];
              if (first) {
                setTags([]);
                loadTags(first.id, undefined, first.endpoint);
                return first.id;
              }
              return null;
            }
            return prev;
          });
        });

        // Try to load server list from Node-RED; fall back gracefully if not supported
        let firstServerId: string | undefined;
        let firstEndpoint: string | undefined;
        try {
          const serverList = await wsClient.getServers();
          if (serverList && serverList.length > 0) {
            setServers(serverList);
            setSelectedServerId(serverList[0].id);
            firstServerId = serverList[0].id;
            firstEndpoint = serverList[0].endpoint;
          }
        } catch {
          console.warn('Could not fetch server list (Node-RED flow may not support get_servers yet)');
        }

        // Incarca subscriptiile active existente (de la alta sesiune/browser)
        try {
          const existingSubs = await wsClient.getSubscriptions();
          if (existingSubs && existingSubs.length > 0) {
            setSubscriptions(existingSubs);
          }
        } catch {
          console.warn('Could not fetch existing subscriptions');
        }

        // endpoint pasat explicit — setServers() e async si nu e inca in state
        await loadTags(firstServerId, undefined, firstEndpoint);
      } catch (err) {
        setConnectionStatus('disconnected');
        setError(err instanceof Error ? err.message : 'Failed to connect');
      }
    };

    initializeConnection();

    return () => {
      wsClient.disconnect();
    };
  }, [wsClient, token]);

  useEffect(() => {
    let lastCount = 0;
    const interval = setInterval(() => {
      const current = updatesRef.current;
      setUpdatesPerSecond(current - lastCount);
      lastCount = current;
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const loadTags = async (serverId?: string, parentNodeId?: string, endpoint?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const resolvedEndpoint = endpoint ?? servers.find(s => s.id === serverId)?.endpoint;
      console.log('Loading tags for server:', serverId, resolvedEndpoint);
      const result = await wsClient.browseTags(parentNodeId, serverId, resolvedEndpoint);
      console.log('Browse result received:', result);
      if (Array.isArray(result)) {
        const parsedTags = parseTagsToTree(result as RawTag[]);
        setTags(parsedTags);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to load tags';
      console.error('Error loading tags:', errorMsg, err);
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddServer = (name: string, endpoint: string) => {
    const id = `dynamic-${Date.now()}`;
    const newServer: OpcUaServer = { id, name, endpoint };
    // Actualizare locala imediata (UX responsive) + sincronizare cu ceilalti clienti
    setServers(prev => [...prev, newServer]);
    setSelectedServerId(id);
    setTags([]);
    loadTags(id, undefined, endpoint);
    wsClient.addServer(newServer);
  };

  const handleDeleteServer = (serverId: string) => {
    wsClient.deleteServer(serverId);
    setServers(prev => {
      const remaining = prev.filter(s => s.id !== serverId);
      if (selectedServerId === serverId && remaining.length > 0) {
        const next = remaining[0];
        setSelectedServerId(next.id);
        setTags([]);
        loadTags(next.id, undefined, next.endpoint);
      }
      return remaining;
    });
  };

  const handleServerChange = (serverId: string) => {
    setSelectedServerId(serverId);
    setTags([]);
    const endpoint = servers.find(s => s.id === serverId)?.endpoint;
    loadTags(serverId, undefined, endpoint);
  };

  const handleRebrowse = async () => {
    await loadTags(selectedServerId ?? undefined);
  };

  const handleSelectTags = async (selectedTags: OpcUaTag[], serverId: string) => {
    const leafTags = selectedTags.filter(tag => tag.nodeId && !tag.isFolder);
    const nodeIds = leafTags.map(tag => tag.nodeId);

    if (nodeIds.length === 0) {
      setError('No valid tags selected for subscription');
      return;
    }

    const selectedServer = servers.find(s => s.id === serverId);
    const endpoint = selectedServer?.endpoint;

    try {
      setError(null);
      wsClient.subscribe(nodeIds, serverId, endpoint, selectedServer?.name).catch(err => {
        console.warn('Subscribe request error:', err);
      });
      const newSubscriptions: Subscription[] = leafTags.map(tag => ({
        tagId: tag.nodeId,
        tagName: tag.name,
        status: 'active',
        serverId,
        serverName: selectedServer?.name ?? serverId,
      }));

      setSubscriptions(prev => {
        const existingKeys = new Set(prev.map(s => `${s.serverId}:${s.tagId}`));
        return [
          ...prev,
          ...newSubscriptions.filter(ns => !existingKeys.has(`${ns.serverId}:${ns.tagId}`))
        ];
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to subscribe to tags');
    }
  };

  const handleUnsubscribe = (tagId: string, serverId?: string) => {
    setError(null);
    setSubscriptions(prev => prev.filter(s => !(s.tagId === tagId && s.serverId === serverId)));
    if (serverId) {
      const endpoint = servers.find(s => s.id === serverId)?.endpoint;
      wsClient.unsubscribe([tagId], serverId, endpoint).catch(err => {
        console.warn('Unsubscribe request error:', err);
      });
    }
  };

  const handleUnsubscribeAll = async () => {
    try {
      setError(null);
      await wsClient.unsubscribeAll();
      setSubscriptions([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear subscriptions');
    }
  };

  const handleSendJsonMqtt = async (config: JsonMqttPublishRequest) => {
    try {
      setError(null);
      setIsSendingJsonMqtt(true);
      await wsClient.sendJsonMqttRequest(config);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send JSON MQTT config');
    } finally {
      setIsSendingJsonMqtt(false);
    }
  };

  const handleSendConversion = async (request: SparkplugPublishRequest) => {
    try {
      setError(null);
      setIsSendingConversion(true);
      await wsClient.sendConversionRequest(request);
      setSparkplugTagIds(new Set(request.topics.flatMap((t) => t.selectedTagIds)));
    } catch (err) {
      console.error('Conversion request error:', err);
      setError(err instanceof Error ? err.message : 'Failed to send conversion request');
    } finally {
      setIsSendingConversion(false);
    }
  };

  const loadTestData = () => {
    const testTags: RawTag[] = [
      {"nodeId":"ns=2;s=Channel1.PLC2.Command_Pump1"},
      {"nodeId":"ns=2;s=Channel1.PLC2.Command_Pump2"},
      {"nodeId":"ns=2;s=Channel1.PLC2.Faults_Pump1"},
      {"nodeId":"ns=2;s=Channel1.PLC2.Faults_Pump2"},
      {"nodeId":"ns=2;s=Channel1.PLC2.FlowRate_Pump1"},
      {"nodeId":"ns=2;s=Channel1.PLC2.FlowRate_Pump2"},
      {"nodeId":"ns=2;s=Channel1.PLC2.Speed_Pump1"},
      {"nodeId":"ns=2;s=Channel1.PLC2.Speed_Pump2"},
      {"nodeId":"ns=2;s=Channel1.PLC2.State_Pump1"},
      {"nodeId":"ns=2;s=Channel1.PLC2.State_Pump2"}
    ];
    const parsedTags = parseTagsToTree(testTags);
    setTags(parsedTags);
  };

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="app">
      <header className="app-header">
        <span className="app-brand">EcoNEXUS</span>
        <div className="header-status">
          <div className={`status-indicator ${connectionStatus}`} />
          <span className="status-text">
            {connectionStatus === 'connected' ? 'Connected' : connectionStatus === 'connecting' ? 'Connecting...' : 'Disconnected'}
          </span>
          <span className={`user-role-badge user-role-badge--${user.role}`}>{user.role}</span>
          {isAdmin && (
            <button className="debug-btn" onClick={loadTestData} title="Load test data">
              Test Data
            </button>
          )}
          <button className="logout-btn" onClick={logout}>Sign Out</button>
        </div>
      </header>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {activeTab === null ? (
        <div className="nav-dashboard">
          <p className="nav-dashboard-subtitle">Select a module to get started</p>
          <div className="nav-tiles-grid">
            <div className="ntg-row">
              <button className="nav-tile-card" onClick={() => setActiveTab('browser')}>
                <span className="ntc-icon">⊞</span>
                <span className="ntc-label">Tag Browser</span>
              </button>
              {isAdmin && (
                <button className="nav-tile-card" onClick={() => setActiveTab('mqtt')}>
                  <span className="ntc-icon">⟁</span>
                  <span className="ntc-label">MQTT Sparkplug B</span>
                </button>
              )}
              {isAdmin && (
                <button className="nav-tile-card" onClick={() => setActiveTab('mqtt-json')}>
                  <span className="ntc-icon">{'{}'}</span>
                  <span className="ntc-label">MQTT JSON</span>
                </button>
              )}
            </div>
            <div className="ntg-row">
              <button className="nav-tile-card" onClick={() => setActiveTab('stats')}>
                <span className="ntc-icon">▦</span>
                <span className="ntc-label">Statistics</span>
              </button>
              <button className="nav-tile-card" onClick={() => setActiveTab('metadata')}>
                <span className="ntc-icon">☰</span>
                <span className="ntc-label">Equipment Metadata</span>
              </button>
              <button className="nav-tile-card" onClick={() => setActiveTab('synoptic')}>
                <span className="ntc-icon">⌗</span>
                <span className="ntc-label">Synoptic (proto)</span>
              </button>
              {isAdmin && (
                <button className="nav-tile-card" onClick={() => setActiveTab('filters')}>
                  <span className="ntc-icon">▽</span>
                  <span className="ntc-label">Tag Filtering</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          <nav className="nav-bar-compact">
            <button className={`nbc-tile ${activeTab === 'browser' ? 'active' : ''}`} onClick={() => setActiveTab('browser')}>
              <span>⊞</span> Tag Browser
            </button>
            {isAdmin && (
              <button className={`nbc-tile ${activeTab === 'mqtt' ? 'active' : ''}`} onClick={() => setActiveTab('mqtt')}>
                <span>⟁</span> MQTT Sparkplug B
              </button>
            )}
            {isAdmin && (
              <button className={`nbc-tile ${activeTab === 'mqtt-json' ? 'active' : ''}`} onClick={() => setActiveTab('mqtt-json')}>
                <span>{'{}'}</span> MQTT JSON
              </button>
            )}
            <button className={`nbc-tile ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>
              <span>▦</span> Statistics
            </button>
            <button className={`nbc-tile ${activeTab === 'metadata' ? 'active' : ''}`} onClick={() => setActiveTab('metadata')}>
              <span>☰</span> Equipment Metadata
            </button>
            <button className={`nbc-tile ${activeTab === 'synoptic' ? 'active' : ''}`} onClick={() => setActiveTab('synoptic')}>
              <span>⌗</span> Synoptic (proto)
            </button>
            {isAdmin && (
              <button className={`nbc-tile ${activeTab === 'filters' ? 'active' : ''}`} onClick={() => setActiveTab('filters')}>
                <span>▽</span> Tag Filtering
              </button>
            )}
            <button className="nbc-home" onClick={() => setActiveTab(null)} title="Back to dashboard">⌂</button>
          </nav>

          {activeTab === 'browser' && (
            <div className="app-container">
              <div className="browser-section">
                <TagBrowser
                  tags={tags}
                  servers={servers}
                  selectedServerId={selectedServerId}
                  onServerChange={handleServerChange}
                  onSelectTags={handleSelectTags}
                  onRebrowse={handleRebrowse}
                  onAddServer={handleAddServer}
                  onDeleteServer={handleDeleteServer}
                  isLoading={isLoading}
                />
              </div>
              <div className="subscriptions-section">
                <SubscriptionManager
                  subscriptions={subscriptions}
                  onUnsubscribe={handleUnsubscribe}
                  onUnsubscribeAll={handleUnsubscribeAll}
                />
              </div>
            </div>
          )}

          {activeTab === 'mqtt' && isAdmin && (
            <div className="app-container-full">
              <MqttSparkplugB
                subscriptions={subscriptions}
                onSendConversion={handleSendConversion}
                isLoading={isSendingConversion}
              />
            </div>
          )}

          {activeTab === 'mqtt-json' && isAdmin && (
            <div className="app-container-full">
              <MqttJsonPublisher
                subscriptions={subscriptions}
                onSendConfig={handleSendJsonMqtt}
                isLoading={isSendingJsonMqtt}
              />
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="app-container-full">
              <StatsPanel
                subscriptions={subscriptions}
                totalUpdates={totalUpdates}
                updatesPerSecond={updatesPerSecond}
                sessionStart={sessionStart}
              />
            </div>
          )}

          {activeTab === 'metadata' && (
            <MetadataManager subscriptions={subscriptions} wsClient={wsClient} token={token ?? ''} />
          )}

          {activeTab === 'synoptic' && (
            <div className="app-container-full">
              <SynopticPrototype subscriptions={subscriptions} wsClient={wsClient} sparkplugTagIds={sparkplugTagIds} />
            </div>
          )}

          {activeTab === 'filters' && isAdmin && (
            <div className="app-container-full">
              <TagFilterManager subscriptions={subscriptions} wsClient={wsClient} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
