import React from 'react';
import { Subscription } from '../types/index';
import './StatsPanel.css';

interface StatsPanelProps {
  subscriptions: Subscription[];
  totalUpdates: number;
  updatesPerSecond: number;
  sessionStart: Date;
}

export const StatsPanel: React.FC<StatsPanelProps> = ({
  subscriptions,
  totalUpdates,
  updatesPerSecond,
  sessionStart,
}) => {
  const sessionDuration = Math.floor((Date.now() - sessionStart.getTime()) / 1000);
  const minutes = Math.floor(sessionDuration / 60);
  const seconds = sessionDuration % 60;
  const activeCount = subscriptions.filter(s => s.status === 'active').length;

  const handlePrint = () => window.print();

  return (
    <div className="stats-panel">
      <div className="stats-header">
        <h2>Session Statistics</h2>
        <button className="print-btn no-print" onClick={handlePrint}>
          Print Report
        </button>
      </div>

      <div className="print-title">
        <h1>EcoNEXUS OPC UA — Session Report</h1>
        <p>Date: {new Date().toLocaleString()} &nbsp;|&nbsp; Session start: {sessionStart.toLocaleTimeString()}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-card-label">Active Subscriptions</span>
          <span className="stat-card-value">{activeCount}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-label">Total Updates</span>
          <span className="stat-card-value">{totalUpdates.toLocaleString()}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-label">Updates / Second</span>
          <span className="stat-card-value">{updatesPerSecond}</span>
        </div>
        <div className="stat-card">
          <span className="stat-card-label">Session Duration</span>
          <span className="stat-card-value">{minutes}m {seconds}s</span>
        </div>
      </div>

      {subscriptions.length > 0 && (
        <div className="stats-table-wrapper">
          <h3>Per-tag details</h3>
          <table className="stats-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Tag</th>
                <th>NodeID</th>
                <th>Status</th>
                <th>Last Value</th>
                <th>Updates</th>
                <th>Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((sub, idx) => (
                <tr key={sub.tagId} className={sub.status}>
                  <td>{idx + 1}</td>
                  <td>{sub.tagName}</td>
                  <td className="node-id">{sub.tagId}</td>
                  <td>
                    <span className={`status-badge ${sub.status}`}>{sub.status}</span>
                  </td>
                  <td>
                    {sub.lastValue !== undefined && sub.lastValue !== null
                      ? String(sub.lastValue)
                      : '—'}
                  </td>
                  <td>{sub.updateCount ?? 0}</td>
                  <td>
                    {sub.timestamp
                      ? new Date(sub.timestamp).toLocaleTimeString()
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subscriptions.length === 0 && (
        <p className="no-data">No active subscriptions. Subscribe to tags to view statistics.</p>
      )}
    </div>
  );
};
