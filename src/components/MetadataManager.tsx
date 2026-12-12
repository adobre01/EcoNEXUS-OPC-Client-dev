import { useState, useEffect } from 'react';
import { EquipmentRecord, EquipmentGeneralData, EquipmentType, Subscription, TagMapping } from '../types';
import { WebSocketClient } from '../utils/websocketClient';
import { EquipmentSvg } from './EquipmentSvg';
import './MetadataManager.css';


interface FieldConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'date' | 'textarea' | 'select';
  unit?: string;
  placeholder?: string;
  options?: string[];
  span?: boolean;
}

const EQUIPMENT_TYPES: EquipmentType[] = [
  'Pump', 'Blower', 'Frequency Converter (VFD)', 'Aerator',
  'Motorized Valve', 'Level Transmitter', 'Pressure Sensor', 'Flow Meter',
  'Electrical Network Analyzer', 'Chlorine Dosing Unit', 'Chlorine Gas Detector',
  'PLC / RTU', 'HMI (Operator Panel)', 'UPS / Battery', 'Solar Panel',
];

const GENERAL_FIELDS: FieldConfig[] = [
  { key: 'cod',                 label: 'Code',                     type: 'text',  placeholder: 'Unique identifier' },
  { key: 'etichetaEchipament',  label: 'Equipment Tag',            type: 'text',  placeholder: 'Barcode / physical tag' },
  { key: 'denumire',            label: 'Name',                     type: 'text',  placeholder: 'Full name', span: true },
  { key: 'pozitieSchema',       label: 'Schema Position',          type: 'text',  placeholder: 'e.g. P1SF, V3, FIT-01' },
  { key: 'locatie',             label: 'Location',                 type: 'text',  placeholder: 'Physical location in station' },
  { key: 'sistem',              label: 'System',                   type: 'text',  placeholder: 'e.g. Pumping system' },
  { key: 'grup',                label: 'Group',                    type: 'text' },
  { key: 'portofoliu',          label: 'Portfolio',                type: 'text',  placeholder: 'e.g. Investments, PIU' },
  { key: 'responsabil',         label: 'Responsible',              type: 'text' },
  { key: 'dataPunereFunctiune1', label: 'Commissioning Date',      type: 'date' },
  { key: 'dataPunereFunctiune2', label: 'Recommissioning Date',    type: 'date' },
  { key: 'gestiune',            label: 'Asset Management',         type: 'text' },
  { key: 'grupa',               label: 'Accounting Group',         type: 'text',  placeholder: 'e.g. 2131' },
  { key: 'subgrupa',            label: 'Subgroup',                 type: 'text' },
  { key: 'codObInv',            label: 'Inv. Object Code',         type: 'text' },
  { key: 'serie',               label: 'Serial No.',               type: 'text' },
  { key: 'observatii',          label: 'Notes',                    type: 'textarea', span: true },
];

const FABRICATIE_FIELDS: FieldConfig[] = [
  { key: 'fabricant',       label: 'Manufacturer',         type: 'text', placeholder: 'e.g. Grundfos, Siemens, Endress+Hauser' },
  { key: 'anFabricatie',    label: 'Year of Manufacture',  type: 'text', placeholder: 'e.g. 2022' },
  { key: 'modelFabricatie', label: 'Model',                type: 'text', placeholder: 'e.g. CM5-4' },
  { key: 'serieFabricatie', label: 'Manufacturing Serial', type: 'text' },
];

const COSTURI_FIELDS: FieldConfig[] = [
  { key: 'zona',     label: 'Zone',         type: 'text' },
  { key: 'purtator', label: 'Cost Centre',  type: 'text' },
];

const DOCUMENTE_FIELDS: FieldConfig[] = [
  { key: 'furnizor',        label: 'Supplier',                     type: 'text' },
  { key: 'distribuitor',    label: 'Distributor',                  type: 'text' },
  { key: 'telefonService',  label: 'Service Phone',                type: 'text' },
  { key: 'nrContract',      label: 'Contract No.',                 type: 'text' },
  { key: 'garantieExpira',  label: 'Warranty Expires',             type: 'date' },
  { key: 'manualTehnicUrl', label: 'Technical Manual (URL / Path)', type: 'text', span: true },
  { key: 'pidDocumentUrl',  label: 'P&ID Document (URL)',          type: 'text', span: true },
  { key: 'codDocFurn',      label: 'Supplier Doc. Code',           type: 'text' },
  { key: 'nrDocFurn',       label: 'Supplier Doc. No.',            type: 'text' },
  { key: 'dataDocFurn',     label: 'Supplier Doc. Date',           type: 'date' },
  { key: 'codDocPF',        label: 'Commissioning Doc. Code',      type: 'text' },
  { key: 'nrDocPF',         label: 'Commissioning Doc. No.',       type: 'text' },
  { key: 'dataDocPF',       label: 'Commissioning Doc. Date',      type: 'date' },
  { key: 'codDocMiscare',   label: 'Movement Doc. Code',           type: 'text' },
  { key: 'nrDocMiscare',    label: 'Movement Doc. No.',            type: 'text' },
  { key: 'dataDocMiscare',  label: 'Movement Doc. Date',           type: 'date' },
];

const EQUIPMENT_SCHEMAS: Partial<Record<EquipmentType, FieldConfig[]>> = {
  'Pump': [
    { key: 'tipPompa',          label: 'Pump Type',               type: 'text',   placeholder: 'e.g. Multi-stage centrifugal' },
    { key: 'qNominal',          label: 'Q Nominal',               type: 'number', unit: 'm³/h' },
    { key: 'hNominal',          label: 'H Nominal',               type: 'number', unit: 'mWC' },
    { key: 'putereMotor',       label: 'Motor Power',             type: 'number', unit: 'kW' },
    { key: 'randamentNominal',  label: 'Nominal Efficiency',      type: 'number', unit: '%' },
    { key: 'turatieNominala',   label: 'Nominal Speed',           type: 'number', unit: 'rpm' },
    { key: 'tensiuneAlimentare', label: 'Supply Voltage',         type: 'number', unit: 'V' },
    { key: 'curentNominal',     label: 'Nominal Current',         type: 'number', unit: 'A' },
    { key: 'frecventaNominala', label: 'Nominal Frequency',       type: 'number', unit: 'Hz' },
    { key: 'gradProtectieMotor', label: 'Motor Protection Grade', type: 'text',   placeholder: 'e.g. IP55' },
    { key: 'clasaIzolatie',     label: 'Insulation Class',        type: 'text',   placeholder: 'e.g. F' },
    { key: 'regimFunctionare',  label: 'Operating Mode',          type: 'select', options: ['S1', 'S2', 'S3', 'S4', 'S5'] },
    { key: 'dnAspiratie',       label: 'DN Suction',              type: 'number', unit: 'mm' },
    { key: 'dnRefulare',        label: 'DN Discharge',            type: 'number', unit: 'mm' },
    { key: 'materialCarcasa',   label: 'Housing Material',        type: 'text',   placeholder: 'e.g. Cast iron / Stainless' },
    { key: 'termistorMontat',   label: 'Thermistor Installed',    type: 'boolean' },
    { key: 'cuConvertizorFrec', label: 'With VFD',                type: 'boolean' },
    { key: 'oreMaximeRevizie',  label: 'Max Hours to Service',    type: 'number', unit: 'hours' },
  ],
  'Blower': [
    { key: 'tipSuflanta',      label: 'Blower Type',             type: 'text',   placeholder: 'e.g. Roots' },
    { key: 'debitAerNominal',  label: 'Nominal Air Flow',        type: 'number', unit: 'm³/h' },
    { key: 'presiuneNominala', label: 'Nominal Pressure',        type: 'number', unit: 'mbar' },
    { key: 'putereMotor',      label: 'Motor Power',             type: 'number', unit: 'kW' },
    { key: 'turatieNominala',  label: 'Nominal Speed',           type: 'number', unit: 'rpm' },
    { key: 'tensiuneAlimentare', label: 'Supply Voltage',        type: 'number', unit: 'V' },
    { key: 'curentNominal',    label: 'Nominal Current',         type: 'number', unit: 'A' },
    { key: 'gradProtectie',    label: 'Protection Grade',        type: 'text',   placeholder: 'e.g. IP55' },
    { key: 'nivelZgomot',      label: 'Noise Level',             type: 'number', unit: 'dB(A)' },
    { key: 'filtruAerMontat',  label: 'Air Filter Installed',    type: 'boolean' },
  ],
  'Frequency Converter (VFD)': [
    { key: 'tipCSF',              label: 'VFD Type',               type: 'text',   placeholder: 'e.g. Siemens G120' },
    { key: 'putereNominala',      label: 'Nominal Power',          type: 'number', unit: 'kW' },
    { key: 'curentNominalIesire', label: 'Nominal Output Current', type: 'number', unit: 'A' },
    { key: 'tensiuneIntrare',     label: 'Input Voltage',          type: 'number', unit: 'V' },
    { key: 'frecventaIesireMax',  label: 'Max Output Frequency',   type: 'number', unit: 'Hz' },
    { key: 'frecventaIesireMin',  label: 'Min Output Frequency',   type: 'number', unit: 'Hz' },
    { key: 'gradProtectie',       label: 'Protection Grade',       type: 'text',   placeholder: 'e.g. IP20' },
    { key: 'protocolComunicatie', label: 'Communication Protocol', type: 'text',   placeholder: 'e.g. Profibus / Profinet' },
    { key: 'versiuneFirmware',    label: 'Firmware Version',       type: 'text' },
    { key: 'tipControl',          label: 'Control Mode',           type: 'text',   placeholder: 'e.g. Sensorless vector' },
  ],
  'Aerator': [
    { key: 'tipAerator',          label: 'Aerator Type',           type: 'text',   placeholder: 'e.g. Surface aerator' },
    { key: 'putereMotor',         label: 'Motor Power',            type: 'number', unit: 'kW' },
    { key: 'turatieMotor',        label: 'Motor Speed',            type: 'number', unit: 'rpm' },
    { key: 'tensiuneAlimentare',  label: 'Supply Voltage',         type: 'number', unit: 'V' },
    { key: 'eficientaTransferO2', label: 'O₂ Transfer Efficiency', type: 'number', unit: 'kgO₂/kWh' },
    { key: 'gradProtectie',       label: 'Protection Grade',       type: 'text',   placeholder: 'e.g. IP68' },
  ],
  'Motorized Valve': [
    { key: 'tipValva',       label: 'Valve Type',           type: 'text',   placeholder: 'e.g. Butterfly / Gate' },
    { key: 'dn',             label: 'DN',                   type: 'number', unit: 'mm' },
    { key: 'pn',             label: 'PN',                   type: 'number', unit: 'bar' },
    { key: 'tipActionare',   label: 'Actuator Type',        type: 'text',   placeholder: 'e.g. Electric 24VDC' },
    { key: 'tensiuneBobina', label: 'Coil Voltage',         type: 'number', unit: 'V' },
    { key: 'timpManevra',    label: 'Actuation Time',       type: 'number', unit: 's' },
    { key: 'pozitieDefault', label: 'Default Position',     type: 'select', options: ['Closed', 'Open'] },
    { key: 'gradProtectie',  label: 'Protection Grade',     type: 'text',   placeholder: 'e.g. IP67' },
    { key: 'materialCorp',   label: 'Body Material',        type: 'text',   placeholder: 'e.g. Cast iron / Stainless' },
    { key: 'cuFeedback',     label: 'With Position Feedback', type: 'boolean' },
  ],
  'Level Transmitter': [
    { key: 'tipPrincipiuMasura', label: 'Measurement Principle',    type: 'text',   placeholder: 'e.g. Hydrostatic, Radar, Ultrasonic' },
    { key: 'gamaMasura',         label: 'Measuring Range',          type: 'number', unit: 'm' },
    { key: 'semnalIesire',       label: 'Output Signal',            type: 'text',   placeholder: 'e.g. 4-20 mA / 2-wire' },
    { key: 'tensiuneAlim',       label: 'Supply Voltage',           type: 'number', unit: 'V' },
    { key: 'precizie',           label: 'Accuracy',                 type: 'number', unit: '% span' },
    { key: 'rezolutie',          label: 'Resolution',               type: 'number', unit: 'mm' },
    { key: 'gradProtectie',      label: 'Protection Grade',         type: 'text',   placeholder: 'e.g. IP68' },
    { key: 'gamaTempLucru',      label: 'Operating Temp. Range',    type: 'text',   placeholder: 'e.g. -40 … +80 °C' },
    { key: 'certificareATEX',    label: 'ATEX Certification',       type: 'text' },
    { key: 'lungimeCablu',       label: 'Cable Length',             type: 'number', unit: 'm' },
  ],
  'Pressure Sensor': [
    { key: 'gamaMasura',        label: 'Measuring Range',          type: 'number', unit: 'bar' },
    { key: 'semnalIesire',      label: 'Output Signal',            type: 'text',   placeholder: 'e.g. 4-20 mA / 2-wire' },
    { key: 'precizie',          label: 'Accuracy (BFSL)',          type: 'number', unit: '% span' },
    { key: 'repetabilitate',    label: 'Repeatability',            type: 'number', unit: '% span' },
    { key: 'conexiuneProcess',  label: 'Process Connection',       type: 'text',   placeholder: 'e.g. G 1/4' },
    { key: 'materialCarcasa',   label: 'Housing Material',         type: 'text',   placeholder: 'e.g. SS 316L' },
    { key: 'tensiuneAlim',      label: 'Supply Voltage',           type: 'number', unit: 'V' },
    { key: 'gamaTempLucru',     label: 'Operating Temp. Range',    type: 'text',   placeholder: 'e.g. -40 … +80 °C' },
    { key: 'gradProtectie',     label: 'Protection Grade',         type: 'text',   placeholder: 'e.g. IP68' },
    { key: 'lungimeCablu',      label: 'Cable Length',             type: 'number', unit: 'm' },
  ],
  'Flow Meter': [
    { key: 'tipDebitmetru',      label: 'Flow Meter Type',         type: 'text',   placeholder: 'e.g. Electromagnetic, Ultrasonic' },
    { key: 'dn',                 label: 'DN',                      type: 'number', unit: 'mm' },
    { key: 'gamaMasuraLs',       label: 'Measuring Range',         type: 'text',   placeholder: 'e.g. 0 … 50 l/s' },
    { key: 'semnalIesire',       label: 'Output Signal',           type: 'text',   placeholder: 'e.g. 4-20 mA' },
    { key: 'iesireImpuls',       label: 'Pulse Output',            type: 'boolean' },
    { key: 'valoareImpuls',      label: 'Pulse Value',             type: 'number', unit: 'm³/imp' },
    { key: 'precizie',           label: 'Accuracy',                type: 'number', unit: '% reading' },
    { key: 'tensiuneAlim',       label: 'Supply Voltage',          type: 'number', unit: 'V' },
    { key: 'gradProtectie',      label: 'Protection Grade',        type: 'text',   placeholder: 'e.g. IP68' },
    { key: 'pn',                 label: 'PN',                      type: 'number', unit: 'bar' },
    { key: 'materialTub',        label: 'Tube Material',           type: 'text',   placeholder: 'e.g. SS 316L' },
    { key: 'protocolComunicatie', label: 'Communication Protocol', type: 'text',   placeholder: 'e.g. Modbus RTU' },
  ],
  'Electrical Network Analyzer': [
    { key: 'tipAnalizor',        label: 'Analyzer Type',           type: 'text',   placeholder: 'e.g. PAC3200' },
    { key: 'parametriMasurati',  label: 'Measured Parameters',     type: 'text',   placeholder: 'e.g. U, I, P, Q, PF, Ep, Eq' },
    { key: 'clasaPrecizie',      label: 'Accuracy Class',          type: 'text',   placeholder: 'e.g. Class 0.5' },
    { key: 'gamaTensiune',       label: 'Voltage Range',           type: 'text',   placeholder: 'e.g. 57 … 690 V' },
    { key: 'gamaCurent',         label: 'Current Range',           type: 'text',   placeholder: 'e.g. 1 … 5 (TC) A' },
    { key: 'protocolComunicatie', label: 'Communication Protocol', type: 'text',   placeholder: 'e.g. Modbus TCP / Profibus' },
    { key: 'gradProtectie',      label: 'Protection Grade',        type: 'text',   placeholder: 'e.g. IP52 / IP20' },
    { key: 'tensiuneAlim',       label: 'Supply Voltage',          type: 'number', unit: 'V' },
  ],
  'Chlorine Dosing Unit': [
    { key: 'tipDozator',         label: 'Dosing Unit Type',        type: 'text',   placeholder: 'e.g. Chlorine gas dosing unit' },
    { key: 'debitMax',           label: 'Max Flow',                type: 'number', unit: 'g/h' },
    { key: 'debitMin',           label: 'Min Flow',                type: 'number', unit: 'g/h' },
    { key: 'gamaReglaj',         label: 'Control Range',           type: 'text',   placeholder: 'e.g. 10 … 1000 g/h' },
    { key: 'semnalComanda',      label: 'Command Signal',          type: 'text',   placeholder: 'e.g. 4-20 mA' },
    { key: 'semnalFeedback',     label: 'Feedback Signal',         type: 'text',   placeholder: 'e.g. 4-20 mA' },
    { key: 'tensiuneAlim',       label: 'Supply Voltage',          type: 'text',   placeholder: 'e.g. 230 AC' },
    { key: 'gradProtectie',      label: 'Protection Grade',        type: 'text',   placeholder: 'e.g. IP54' },
    { key: 'capacitateCilindru', label: 'Cylinder Capacity',       type: 'number', unit: 'kg' },
  ],
  'Chlorine Gas Detector': [
    { key: 'gamaMasura',     label: 'Measuring Range',             type: 'text',   placeholder: 'e.g. 0 … 5 ppm Cl₂' },
    { key: 'pragAlarma',     label: 'Alarm Threshold',             type: 'number', unit: 'ppm' },
    { key: 'tipSenzor',      label: 'Sensor Type',                 type: 'text',   placeholder: 'e.g. Electrochemical' },
    { key: 'semnalIesire',   label: 'Output / Alarm Signal',       type: 'text',   placeholder: 'e.g. NO/NC Relay' },
    { key: 'intervalCalib',  label: 'Calibration Interval',        type: 'number', unit: 'months' },
    { key: 'dataCalib',      label: 'Last Calibration Date',       type: 'date' },
    { key: 'gradProtectie',  label: 'Protection Grade',            type: 'text',   placeholder: 'e.g. IP54' },
  ],
  'PLC / RTU': [
    { key: 'tipCPU',               label: 'CPU Type',                      type: 'text',   placeholder: 'e.g. Siemens S7-1200' },
    { key: 'nrIntrariDigitale',    label: 'No. Digital Inputs',            type: 'number', unit: 'pcs' },
    { key: 'nrIesiriDigitale',     label: 'No. Digital Outputs',           type: 'number', unit: 'pcs' },
    { key: 'nrIntrariAnalogice',   label: 'No. Analog Inputs',             type: 'number', unit: 'pcs' },
    { key: 'nrIesiriAnalogice',    label: 'No. Analog Outputs',            type: 'number', unit: 'pcs' },
    { key: 'memorieProgram',       label: 'Program Memory',                type: 'number', unit: 'bytes' },
    { key: 'memorieDate',          label: 'Data Memory',                   type: 'number', unit: 'bytes' },
    { key: 'protocoaleCom',        label: 'Communication Protocols',       type: 'text',   placeholder: 'e.g. Profinet / Modbus / MPI', span: true },
    { key: 'tensiuneAlimentare',   label: 'Supply Voltage',                type: 'number', unit: 'V' },
    { key: 'temperaturaLucru',     label: 'Operating Temperature',         type: 'text',   placeholder: 'e.g. -30 … +50 °C' },
    { key: 'versiuneSoftware',     label: 'Software Version',              type: 'text' },
    { key: 'dataUltimaIncarcare',  label: 'Last Software Upload Date',     type: 'date' },
    { key: 'tipModemGSM',          label: 'GSM Modem Type',                type: 'text' },
    { key: 'nrSIM',                label: 'SIM No.',                       type: 'text' },
    { key: 'operatorGSM',          label: 'GSM Operator',                  type: 'text' },
  ],
  'HMI (Operator Panel)': [
    { key: 'tipDisplay',            label: 'Display Type',             type: 'text',   placeholder: 'e.g. TFT Touch Panel' },
    { key: 'diagonala',             label: 'Diagonal',                 type: 'number', unit: 'inch' },
    { key: 'rezolutie',             label: 'Resolution',               type: 'text',   placeholder: 'e.g. 800 × 400 px' },
    { key: 'sistemOperare',         label: 'Operating System',         type: 'text',   placeholder: 'e.g. Windows CE' },
    { key: 'gradProtectieFrontal',  label: 'Front Protection Grade',   type: 'text',   placeholder: 'e.g. IP65' },
    { key: 'interfataCom',          label: 'Communication Interface',  type: 'text',   placeholder: 'e.g. Ethernet RJ45 / Profinet' },
    { key: 'tensiuneAlimentare',    label: 'Supply Voltage',           type: 'number', unit: 'V' },
    { key: 'versiuneAplicatie',     label: 'Application Version',      type: 'text' },
  ],
  'UPS / Battery': [
    { key: 'tipBaterie',        label: 'Battery Type',               type: 'text',   placeholder: 'e.g. AGM / Gel' },
    { key: 'capacitate',        label: 'Capacity',                   type: 'number', unit: 'Ah' },
    { key: 'tensiuneNominala',  label: 'Nominal Voltage',            type: 'number', unit: 'V' },
    { key: 'autonomieMin',      label: 'Min Autonomy',               type: 'number', unit: 'hours' },
    { key: 'curentIncarcare',   label: 'Charging Current',           type: 'number', unit: 'A' },
    { key: 'dataMontaj',        label: 'Installation Date',          type: 'date' },
    { key: 'durataViataEst',    label: 'Estimated Lifespan',         type: 'number', unit: 'years' },
    { key: 'dataInlocuirePlan', label: 'Planned Replacement Date',   type: 'date' },
  ],
  'Solar Panel': [
    { key: 'putereNominala',    label: 'Nominal Power (STC)',    type: 'number', unit: 'W' },
    { key: 'nrCelule',         label: 'No. Cells',              type: 'number', unit: 'pcs' },
    { key: 'tensiuneIesire',    label: 'Output Voltage (Vmp)',   type: 'number', unit: 'V' },
    { key: 'curentMax',        label: 'Max Current (Imp)',       type: 'number', unit: 'A' },
    { key: 'randament',        label: 'Efficiency',              type: 'number', unit: '%' },
    { key: 'tipCelula',        label: 'Cell Type',              type: 'text',   placeholder: 'e.g. Monocrystalline' },
    { key: 'suprafata',        label: 'Surface Area',            type: 'number', unit: 'm²' },
    { key: 'orientare',        label: 'Orientation / Tilt',      type: 'text',   placeholder: 'e.g. South / 35 degrees' },
    { key: 'regulatorIncarcare', label: 'Charge Controller',    type: 'text',   placeholder: 'e.g. MPPT 800W' },
  ],
};

interface ProcessViewParam {
  key: string;
  label: string;
  unit?: string;
  isStatus?: boolean;
}

const PROCESS_VIEW_PARAMS: Partial<Record<EquipmentType, ProcessViewParam[]>> = {
  'Pump': [
    { key: 'running',  label: 'Status',           isStatus: true },
    { key: 'speed',    label: 'Speed',             unit: 'rpm' },
    { key: 'power',    label: 'Power',             unit: 'kW' },
    { key: 'pressure', label: 'Outlet Pressure',   unit: 'bar' },
    { key: 'flow',     label: 'Flow Rate',         unit: 'm³/h' },
  ],
  'Blower': [
    { key: 'running',  label: 'Status',            isStatus: true },
    { key: 'pressure', label: 'Outlet Pressure',   unit: 'mbar' },
    { key: 'flow',     label: 'Air Flow',          unit: 'm³/h' },
    { key: 'power',    label: 'Power',             unit: 'kW' },
  ],
  'Frequency Converter (VFD)': [
    { key: 'running',   label: 'Status',           isStatus: true },
    { key: 'frequency', label: 'Output Freq.',     unit: 'Hz' },
    { key: 'current',   label: 'Output Current',   unit: 'A' },
    { key: 'speed',     label: 'Motor Speed',      unit: 'rpm' },
  ],
  'Aerator': [
    { key: 'running',     label: 'Status',         isStatus: true },
    { key: 'power',       label: 'Power',          unit: 'kW' },
    { key: 'dissolved_o2', label: 'Dissolved O₂', unit: 'mg/L' },
  ],
  'Motorized Valve': [
    { key: 'position', label: 'Position',          unit: '%' },
    { key: 'open',     label: 'Open',              isStatus: true },
    { key: 'closed',   label: 'Closed',            isStatus: true },
    { key: 'fault',    label: 'Fault',             isStatus: true },
  ],
  'Level Transmitter': [
    { key: 'level',   label: 'Level',              unit: 'm' },
    { key: 'percent', label: 'Level',              unit: '%' },
  ],
  'Pressure Sensor': [
    { key: 'pressure', label: 'Pressure',          unit: 'bar' },
  ],
  'Flow Meter': [
    { key: 'flow',      label: 'Flow Rate',        unit: 'm³/h' },
    { key: 'totalizer', label: 'Totalizer',        unit: 'm³' },
    { key: 'velocity',  label: 'Velocity',         unit: 'm/s' },
  ],
  'Electrical Network Analyzer': [
    { key: 'active_power',  label: 'Active Power', unit: 'kW' },
    { key: 'voltage',       label: 'Voltage',      unit: 'V' },
    { key: 'current',       label: 'Current',      unit: 'A' },
    { key: 'power_factor',  label: 'Power Factor' },
  ],
  'Chlorine Dosing Unit': [
    { key: 'running',     label: 'Status',         isStatus: true },
    { key: 'dosing_rate', label: 'Dosing Rate',    unit: 'g/h' },
    { key: 'level',       label: 'Container Level', unit: '%' },
  ],
  'Chlorine Gas Detector': [
    { key: 'concentration', label: 'Cl₂ Conc.',   unit: 'ppm' },
    { key: 'alarm',         label: 'Alarm',        isStatus: true },
  ],
  'PLC / RTU': [
    { key: 'cpu_ok',      label: 'CPU Status',     isStatus: true },
    { key: 'comms_ok',    label: 'Comms',          isStatus: true },
    { key: 'program_run', label: 'Program Running', isStatus: true },
  ],
  'HMI (Operator Panel)': [
    { key: 'online', label: 'Online',              isStatus: true },
  ],
  'UPS / Battery': [
    { key: 'battery_level', label: 'Battery Level', unit: '%' },
    { key: 'on_battery',    label: 'On Battery',    isStatus: true },
    { key: 'charging',      label: 'Charging',      isStatus: true },
  ],
  'Solar Panel': [
    { key: 'power',   label: 'Generated Power',    unit: 'W' },
    { key: 'voltage', label: 'Output Voltage',     unit: 'V' },
  ],
};

function formatLiveValue(value: unknown, isStatus: boolean): string {
  if (value === undefined || value === null) return '—';
  if (isStatus) {
    if (typeof value === 'boolean') return value ? 'ON' : 'OFF';
    if (typeof value === 'number') return value !== 0 ? 'ON' : 'OFF';
    return String(value);
  }
  if (typeof value === 'number') return parseFloat(value.toFixed(3)).toString();
  return String(value);
}

function liveStatusClass(value: unknown): string {
  if (value === undefined || value === null) return 'pv-status--unknown';
  if (typeof value === 'boolean') return value ? 'pv-status--on' : 'pv-status--off';
  if (typeof value === 'number') return value !== 0 ? 'pv-status--on' : 'pv-status--off';
  return 'pv-status--unknown';
}

const EMPTY_GENERAL: EquipmentGeneralData = {
  cod: '', etichetaEchipament: '', denumire: '', pozitieSchema: '',
  tipEchipament: '', locatie: '', portofoliu: '', sistem: '', grup: '',
  responsabil: '', dataPunereFunctiune1: '', dataPunereFunctiune2: '',
  gestiune: '', grupa: '', subgrupa: '', parteMijlocFix: false,
  cotaParte: '', codObInv: '', serie: '', observatii: '',
  zona: '', purtator: '',
  furnizor: '', distribuitor: '', telefonService: '', nrContract: '',
  codDocFurn: '', nrDocFurn: '', dataDocFurn: '',
  garantieExpira: '', manualTehnicUrl: '', pidDocumentUrl: '',
  codDocPF: '', nrDocPF: '', dataDocPF: '',
  codDocMiscare: '', nrDocMiscare: '', dataDocMiscare: '',
  fabricant: '', anFabricatie: '', modelFabricatie: '', serieFabricatie: '',
};

interface Props {
  subscriptions: Subscription[];
  wsClient: WebSocketClient;
  token: string;
}

export function MetadataManager({ subscriptions, wsClient, token }: Props) {
  const [records, setRecords] = useState<EquipmentRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editData, setEditData] = useState<EquipmentRecord | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [pendingSelectId, setPendingSelectId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [pidUploadStatus, setPidUploadStatus] = useState<'idle' | 'uploading' | 'error'>('idle');
  const [pidUploadError, setPidUploadError] = useState<string>('');
  const [showPidViewer, setShowPidViewer] = useState(false);

  useEffect(() => {
    wsClient.getMetadata()
      .then(data => setRecords(Array.isArray(data) ? data : []))
      .catch(() => setRecords([]))
      .finally(() => setIsLoading(false));
  }, [wsClient]);

  const handleNew = () => {
    const id = `eq-${Date.now()}`;
    const now = new Date().toISOString();
    setEditData({
      id, tagId: '',
      tagMapping: {},
      general: { ...EMPTY_GENERAL },
      specific: {},
      createdAt: now, updatedAt: now,
    });
    setSelectedId(id);
    setIsDirty(true);
  };

  const handleSelect = (id: string) => {
    if (isDirty) {
      setPendingSelectId(id);
      return;
    }
    const record = records.find(r => r.id === id);
    if (record) {
      setEditData(JSON.parse(JSON.stringify(record)));
      setSelectedId(id);
      setIsDirty(false);
    }
  };

  const applyPendingSelect = (targetId: string) => {
    const record = records.find(r => r.id === targetId);
    if (record) {
      setEditData(JSON.parse(JSON.stringify(record)));
      setSelectedId(targetId);
      setIsDirty(false);
    } else {
      setEditData(null); setSelectedId(null); setIsDirty(false);
    }
    setPendingSelectId(null);
  };

  const handlePendingDiscard = () => {
    if (pendingSelectId) applyPendingSelect(pendingSelectId);
  };

  const handlePendingSave = async () => {
    const targetId = pendingSelectId;
    await handleSave();
    if (targetId) applyPendingSelect(targetId);
  };

  const handleSave = async () => {
    if (!editData) return;
    const updated = { ...editData, updatedAt: new Date().toISOString() };
    const exists = records.some(r => r.id === updated.id);
    const next = exists ? records.map(r => r.id === updated.id ? updated : r) : [...records, updated];
    setSaveStatus('saving');
    try {
      await wsClient.saveMetadata(next);
      setRecords(next);
      setEditData(updated);
      setIsDirty(false);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch {
      setSaveStatus('error');
    }
  };

  const handleDelete = async (id: string) => {
    if (deleteConfirmId !== id) {
      setDeleteConfirmId(id);
      return;
    }
    setDeleteConfirmId(null);
    const next = records.filter(r => r.id !== id);
    try {
      await wsClient.saveMetadata(next);
      setRecords(next);
      if (selectedId === id) { setSelectedId(null); setEditData(null); setIsDirty(false); }
    } catch {
      console.error('Failed to delete metadata record');
    }
  };

  const handleDiscard = () => {
    const persisted = records.find(r => r.id === selectedId);
    if (persisted) {
      setEditData(JSON.parse(JSON.stringify(persisted)));
    } else {
      setEditData(null); setSelectedId(null);
    }
    setIsDirty(false);
  };

  const setGeneral = (key: string, value: string | boolean) => {
    if (!editData) return;
    const updatedGeneral = { ...editData.general, [key]: value };
    if (key === 'tipEchipament') {
      const schema = EQUIPMENT_SCHEMAS[value as EquipmentType] ?? [];
      const emptySpecific: Record<string, string | boolean> = {};
      schema.forEach(f => { emptySpecific[f.key] = f.type === 'boolean' ? false : ''; });
      setEditData({ ...editData, general: updatedGeneral, specific: emptySpecific });
    } else {
      setEditData({ ...editData, general: updatedGeneral });
    }
    setIsDirty(true);
  };

  const setSpecific = (key: string, value: string | boolean) => {
    if (!editData) return;
    setEditData({ ...editData, specific: { ...editData.specific, [key]: value } });
    setIsDirty(true);
  };

  const setTagMapping = (paramKey: string, tagId: string) => {
    if (!editData) return;
    const mapping: TagMapping = { ...(editData.tagMapping ?? {}), [paramKey]: tagId };
    setEditData({ ...editData, tagMapping: mapping });
    setIsDirty(true);
  };

  const handlePidUpload = (file: File) => {
    setPidUploadStatus('uploading');
    setPidUploadError('');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.split(',')[1] ?? '';
        const response = await fetch('http://localhost:1880/api/upload-pid', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, filename: file.name, fileBase64: base64 }),
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Upload failed');
        }
        setGeneral('pidDocumentUrl', data.url);
        setPidUploadStatus('idle');
      } catch (err) {
        setPidUploadStatus('error');
        setPidUploadError(err instanceof Error ? err.message : 'Upload failed');
      }
    };
    reader.onerror = () => {
      setPidUploadStatus('error');
      setPidUploadError('Could not read file');
    };
    reader.readAsDataURL(file);
  };

  const renderField = (
    field: FieldConfig,
    value: string | boolean | undefined,
    onChange: (key: string, val: string | boolean) => void
  ) => {
    const val = value ?? (field.type === 'boolean' ? false : '');
    const cls = `meta-field${field.span ? ' meta-field--span' : ''}`;

    if (field.type === 'boolean') {
      return (
        <div key={field.key} className={cls + ' meta-field--bool'}>
          <label className="meta-label-bool">
            <input type="checkbox" checked={val as boolean}
              onChange={e => onChange(field.key, e.target.checked)} />
            {field.label}
          </label>
        </div>
      );
    }
    if (field.type === 'textarea') {
      return (
        <div key={field.key} className={cls}>
          <label className="meta-label">{field.label}</label>
          <textarea className="meta-input meta-textarea" value={val as string}
            placeholder={field.placeholder} rows={3}
            onChange={e => onChange(field.key, e.target.value)} />
        </div>
      );
    }
    if (field.type === 'select' && field.options) {
      return (
        <div key={field.key} className={cls}>
          <label className="meta-label">{field.label}</label>
          <select className="meta-input" value={val as string}
            onChange={e => onChange(field.key, e.target.value)}>
            <option value="">— select —</option>
            {field.options.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      );
    }
    return (
      <div key={field.key} className={cls}>
        <label className="meta-label">
          {field.label}
          {field.unit && <span className="meta-unit">{field.unit}</span>}
        </label>
        <input className="meta-input" type={field.type === 'date' ? 'date' : 'text'}
          value={val as string} placeholder={field.placeholder}
          onChange={e => onChange(field.key, e.target.value)} />
      </div>
    );
  };

  const filteredRecords = records.filter(r => {
    const t = searchTerm.toLowerCase();
    return r.general.cod.toLowerCase().includes(t)
      || r.general.denumire.toLowerCase().includes(t)
      || r.general.tipEchipament.toLowerCase().includes(t)
      || r.general.locatie.toLowerCase().includes(t);
  });

  const specificSchema = editData ? (EQUIPMENT_SCHEMAS[editData.general.tipEchipament] ?? []) : [];
  const processParams = editData ? (PROCESS_VIEW_PARAMS[editData.general.tipEchipament] ?? []) : [];

  return (
    <div className="metadata-manager">

      {/* ── SIDEBAR ── */}
      <div className="meta-sidebar">
        <div className="meta-sidebar-header">
          <span className="meta-sidebar-title">Equipment</span>
          <button className="meta-btn meta-btn--primary meta-btn--sm" onClick={handleNew}>+ New</button>
        </div>
        <div className="meta-search-wrap">
          <input className="meta-search" type="text" placeholder="Search equipment..."
            value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
        <div className="meta-list">
          {filteredRecords.length === 0 && (
            <div className="meta-list-empty">
              {records.length === 0 ? 'No equipment. Click + New.' : 'No results.'}
            </div>
          )}
          {filteredRecords.map(r => (
            <div key={r.id}
              className={`meta-list-item${selectedId === r.id ? ' meta-list-item--active' : ''}`}
              onClick={() => handleSelect(r.id)}>
              <div className="meta-list-item-main">
                <span className="meta-list-cod">{r.general.cod || '(no code)'}</span>
                <span className="meta-list-name">{r.general.denumire || '(no name)'}</span>
              </div>
              <div className="meta-list-item-sub">
                {r.general.tipEchipament && <span className="meta-list-type">{r.general.tipEchipament}</span>}
                {r.general.locatie && <span className="meta-list-loc">{r.general.locatie}</span>}
              </div>
              {deleteConfirmId === r.id ? (
                <div className="meta-list-delete-confirm" onClick={e => e.stopPropagation()}>
                  <span>Delete?</span>
                  <button className="meta-list-confirm-yes" onClick={e => { e.stopPropagation(); handleDelete(r.id); }}>Yes</button>
                  <button className="meta-list-confirm-no" onClick={e => { e.stopPropagation(); setDeleteConfirmId(null); }}>No</button>
                </div>
              ) : (
                <button className="meta-list-delete" title="Delete"
                  onClick={e => { e.stopPropagation(); handleDelete(r.id); }}>✕</button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── FORM PANEL ── */}
      <div className="meta-content">
        {isLoading ? (
          <div className="meta-empty-state">
            <p>Loading metadata...</p>
          </div>
        ) : !editData ? (
          <div className="meta-empty-state">
            <div className="meta-empty-icon">📋</div>
            <p>Select equipment or create a new one.</p>
            <button className="meta-btn meta-btn--primary" onClick={handleNew}>+ New Equipment</button>
          </div>
        ) : (
          <>
            {pendingSelectId && (
              <div className="meta-unsaved-warning">
                <span>You have unsaved changes. What would you like to do?</span>
                <div className="meta-unsaved-actions">
                  <button className="meta-btn meta-btn--ghost meta-btn--sm" onClick={() => setPendingSelectId(null)}>Cancel</button>
                  <button className="meta-btn meta-btn--ghost meta-btn--sm" onClick={handlePendingDiscard}>Discard</button>
                  <button className="meta-btn meta-btn--primary meta-btn--sm" onClick={handlePendingSave}>Save and continue</button>
                </div>
              </div>
            )}
            {/* Toolbar */}
            <div className="meta-toolbar">
              <div className="meta-toolbar-title">
                {editData.general.denumire || 'New equipment'}
                {isDirty && <span className="meta-dirty-badge">unsaved</span>}
              </div>
              <div className="meta-toolbar-actions">
                {isDirty && <button className="meta-btn meta-btn--ghost" onClick={handleDiscard}>Discard</button>}
                <button
                  className="meta-btn meta-btn--primary"
                  onClick={handleSave}
                  disabled={saveStatus === 'saving'}
                >
                  {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved ✓' : saveStatus === 'error' ? 'Error ✕' : 'Save'}
                </button>
              </div>
            </div>

            <div className="meta-form-scroll">

              {/* ── 1. EQUIPMENT TYPE ── */}
              <div className="meta-block">
                <div className="meta-block-title meta-block-title--type">Equipment Type</div>
                <div className="meta-grid">
                  <div className="meta-field meta-field--span">
                    <label className="meta-label">Category / Type</label>
                    <select className="meta-input meta-input--type"
                      value={editData.general.tipEchipament}
                      onChange={e => setGeneral('tipEchipament', e.target.value as EquipmentType)}>
                      <option value="">— select equipment type —</option>
                      {EQUIPMENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* ── 2. PROCESS VIEW ── */}
              {editData.general.tipEchipament && processParams.length > 0 && (
                <div className="meta-block meta-block--process-view">
                  <div className="meta-block-title meta-block-title--process">
                    Process View — {editData.general.tipEchipament}
                  </div>
                  <div className="pv-container">
                    <div className="pv-symbol">
                      <EquipmentSvg type={editData.general.tipEchipament} size={80} />
                      {(() => {
                        const sp = processParams.find(p => p.isStatus);
                        if (!sp) return null;
                        const tid = editData.tagMapping?.[sp.key];
                        if (!tid) return null;
                        const val = subscriptions.find(s => s.tagId === tid)?.lastValue;
                        return (
                          <div className={`pv-status-pill ${liveStatusClass(val)}`}>
                            {formatLiveValue(val, true)}
                          </div>
                        );
                      })()}
                    </div>
                    <div className="pv-params">
                      {subscriptions.length === 0 && (
                        <p className="pv-no-subs">No active subscriptions — subscribe to OPC UA tags first.</p>
                      )}
                      <table className="pv-table">
                        <thead>
                          <tr>
                            <th>Parameter</th>
                            <th>Live Value</th>
                            <th>OPC UA Tag</th>
                          </tr>
                        </thead>
                        <tbody>
                          {processParams.map(param => {
                            const mappedId = editData.tagMapping?.[param.key] ?? '';
                            const liveVal = mappedId
                              ? subscriptions.find(s => s.tagId === mappedId)?.lastValue
                              : undefined;
                            return (
                              <tr key={param.key}>
                                <td className="pv-td-label">
                                  {param.label}
                                  {param.unit && <span className="pv-unit">{param.unit}</span>}
                                </td>
                                <td className="pv-td-value">
                                  {param.isStatus ? (
                                    <span className={`pv-status-badge ${liveStatusClass(liveVal)}`}>
                                      {formatLiveValue(liveVal, true)}
                                    </span>
                                  ) : (
                                    <span className="pv-numeric">{formatLiveValue(liveVal, false)}</span>
                                  )}
                                </td>
                                <td className="pv-td-select">
                                  <select
                                    className="meta-input pv-tag-select"
                                    value={mappedId}
                                    onChange={e => setTagMapping(param.key, e.target.value)}
                                  >
                                    <option value="">— not mapped —</option>
                                    {subscriptions.map(s => (
                                      <option key={`${s.serverId}-${s.tagId}`} value={s.tagId}>
                                        {s.tagName}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* ── 3. SPECIFIC CHARACTERISTICS ── */}
              {specificSchema.length > 0 && (
                <div className="meta-block meta-block--specific">
                  <div className="meta-block-title">
                    Specific Characteristics — {editData.general.tipEchipament}
                  </div>
                  <div className="meta-grid">
                    {specificSchema.map(field =>
                      renderField(field, editData.specific[field.key] as string | boolean | undefined, setSpecific)
                    )}
                  </div>
                </div>
              )}

              {/* ── 3. GENERAL DATA ── */}
              <div className="meta-block">
                <div className="meta-block-title">General</div>
                <div className="meta-grid">
                  <div className="meta-field meta-field--bool">
                    <label className="meta-label-bool">
                      <input type="checkbox" checked={editData.general.parteMijlocFix}
                        onChange={e => setGeneral('parteMijlocFix', e.target.checked)} />
                      Part of a Fixed Asset
                    </label>
                  </div>
                  {GENERAL_FIELDS.map(f =>
                    renderField(f, editData.general[f.key as keyof EquipmentGeneralData] as string | boolean | undefined, setGeneral)
                  )}
                </div>
              </div>

              {/* ── 4. MANUFACTURING DATA ── */}
              <div className="meta-block">
                <div className="meta-block-title">Manufacturing Data</div>
                <div className="meta-grid">
                  {FABRICATIE_FIELDS.map(f =>
                    renderField(f, editData.general[f.key as keyof EquipmentGeneralData] as string | boolean | undefined, setGeneral)
                  )}
                </div>
              </div>

              {/* ── 5. COST OBJECTS ── */}
              <div className="meta-block">
                <div className="meta-block-title">Cost Objects</div>
                <div className="meta-grid">
                  {COSTURI_FIELDS.map(f =>
                    renderField(f, editData.general[f.key as keyof EquipmentGeneralData] as string | boolean | undefined, setGeneral)
                  )}
                </div>
              </div>

              {/* ── 6. DOCUMENTS ── */}
              <div className="meta-block">
                <div className="meta-block-title">Documents</div>
                <div className="meta-grid">
                  {DOCUMENTE_FIELDS.map(f =>
                    renderField(f, editData.general[f.key as keyof EquipmentGeneralData] as string | boolean | undefined, setGeneral)
                  )}
                </div>
                <div className="meta-field meta-field--span" style={{ marginTop: 12 }}>
                  <label>P&ID Document (file)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      disabled={pidUploadStatus === 'uploading'}
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) handlePidUpload(file);
                        e.target.value = '';
                      }}
                    />
                    {pidUploadStatus === 'uploading' && <span>Uploading...</span>}
                    {pidUploadStatus === 'error' && <span style={{ color: '#c0392b' }}>{pidUploadError}</span>}
                    {editData.general.pidDocumentUrl && (
                      <button type="button" onClick={() => setShowPidViewer(true)}>
                        View P&ID
                      </button>
                    )}
                  </div>
                </div>
              </div>



            </div>
          </>
        )}
      </div>

      {showPidViewer && editData?.general.pidDocumentUrl && (
        <div
          className="pid-viewer-overlay"
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
          }}
          onClick={() => setShowPidViewer(false)}
        >
          <div
            style={{ width: '85%', height: '85%', background: '#fff', borderRadius: 6, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 8, background: '#f0f0f0' }}>
              <button type="button" onClick={() => setShowPidViewer(false)}>Close</button>
            </div>
            <embed
              src={editData.general.pidDocumentUrl}
              type="application/pdf"
              width="100%"
              height="100%"
            />
          </div>
        </div>
      )}
    </div>
  );
}
