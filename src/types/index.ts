export interface OpcUaServer {
  id: string;
  name: string;
  endpoint: string;
}

export interface OpcUaTag {
  id: string;
  name: string;
  nodeId: string;
  children?: OpcUaTag[];
  isFolder?: boolean;
  level?: number;
  path?: string[];
}

export interface Subscription {
  tagId: string;
  tagName: string;
  status: 'active' | 'inactive' | 'error';
  lastValue?: unknown;
  timestamp?: Date;
  updateCount?: number;
  serverId?: string;
  serverName?: string;
  dataType?: string;
}

export interface WebSocketMessage {
  type:
    | 'browse'
    | 'subscribe'
    | 'unsubscribe'
    | 'unsubscribe-all'
    | 'mqtt-sparkplug-b'
    | 'mqtt-json'
    | 'browse_result'
    | 'subscription_update'
    | 'subscription_list_sync'
    | 'get_subscriptions'
    | 'server_list_sync'
    | 'add_server'
    | 'delete_server'
    | 'get_servers'
    | 'servers_result'
    | 'get_metadata'
    | 'save_metadata'
    | 'synoptic-publish'
    | 'get_synoptic'
    | 'get_filter_config'
    | 'save_filter_config';
  payload: unknown;
  requestId?: string;
  token?: string;
}

export interface BrowseRequest {
  parentNodeId?: string;
  serverId?: string;
}

export interface SubscribeRequest {
  tagIds: string[];
  serverId: string;
}

export interface MqttSparkplugBRequest {
  selectedTagIds: string[];
  topic: string;
}

export interface SparkplugTopicConfig {
  id: string;
  topic: string;
  selectedTagIds: string[];
}

export interface RawTag {
  nodeId: string;
}

export interface JsonMqttBrokerConfig {
  url: string;
  port: number;
  clientId: string;
  username?: string;
  password?: string;
}

export interface JsonMqttTopicEntry {
  id: string;
  topicTemplate: string;
  selectedTagIds: string[];
  qos: 0 | 1 | 2;
  retain: boolean;
}

export interface JsonMqttPublishRequest {
  broker: JsonMqttBrokerConfig;
  topics: JsonMqttTopicEntry[];
}

export interface SparkplugPublishRequest {
  broker: JsonMqttBrokerConfig;
  topics: SparkplugTopicConfig[];
}

export interface SynopticInstancePayload {
  name: string;
  symbolType: string;
  position: { x: number; y: number };
  dimension: { width: number; height: number };
  alarms: { label: string; tagId: string | null; value: unknown }[];
  valueBindings: { label: string; tagId: string | null; value: unknown }[];
}

export type EquipmentType =
  | 'Pump'
  | 'Blower'
  | 'Frequency Converter (VFD)'
  | 'Aerator'
  | 'Motorized Valve'
  | 'Level Transmitter'
  | 'Pressure Sensor'
  | 'Flow Meter'
  | 'Electrical Network Analyzer'
  | 'Chlorine Dosing Unit'
  | 'Chlorine Gas Detector'
  | 'PLC / RTU'
  | 'HMI (Operator Panel)'
  | 'UPS / Battery'
  | 'Solar Panel'
  | '';

export interface EquipmentGeneralData {
  cod: string;
  etichetaEchipament: string;
  denumire: string;
  pozitieSchema: string;
  tipEchipament: EquipmentType;
  locatie: string;
  portofoliu: string;
  sistem: string;
  grup: string;
  responsabil: string;
  dataPunereFunctiune1: string;
  dataPunereFunctiune2: string;
  gestiune: string;
  grupa: string;
  subgrupa: string;
  parteMijlocFix: boolean;
  cotaParte: string;
  codObInv: string;
  serie: string;
  observatii: string;
  // Obiecte de Cost
  zona: string;
  purtator: string;
  // Documente
  furnizor: string;
  distribuitor: string;
  telefonService: string;
  nrContract: string;
  codDocFurn: string;
  nrDocFurn: string;
  dataDocFurn: string;
  garantieExpira: string;
  manualTehnicUrl: string;
  pidDocumentUrl: string;
  codDocPF: string;
  nrDocPF: string;
  dataDocPF: string;
  codDocMiscare: string;
  nrDocMiscare: string;
  dataDocMiscare: string;
  // Date Fabricatie
  fabricant: string;
  anFabricatie: string;
  modelFabricatie: string;
  serieFabricatie: string;
}

export type FilterStrategy = 'none' | 'deadband' | 'rate_limit' | 'cos' | 'delta_percent' | 'deadband_rate_limit';

export interface TagFilterEntry {
  strategy: FilterStrategy;
  params: Record<string, number>;
}

// Cheia e tipul real OPC UA (ex. "Boolean", "Int32", "Double") - dinamic,
// nu fixat la numeric/boolean, pt ca JS nu distinge Int32 de Double.
export type FilterDefaults = Record<string, TagFilterEntry>;

// Un tag apare in "overrides" DOAR daca are o exceptie explicita; absenta
// lui din aceasta lista inseamna "foloseste implicitul pe tip" (defaults).
export interface TagFilterConfigState {
  defaults: FilterDefaults;
  overrides: Record<string, TagFilterEntry>;
}

export type TagMapping = Record<string, string>;

export interface EquipmentRecord {
  id: string;
  tagId: string;
  tagMapping: TagMapping;
  general: EquipmentGeneralData;
  specific: Record<string, string | boolean>;
  createdAt: string;
  updatedAt: string;
}
