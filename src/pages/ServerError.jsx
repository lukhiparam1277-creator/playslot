import React from 'react';
import { Link } from 'react-router-dom';

export const ServerError = ({ error, onReset }) => {
  return (
    <div className="container" style={{ padding: '80px 20px', textAlign: 'center', maxWidth: '640px' }}>
      <div style={{ fontSize: '4.5rem', marginBottom: '16px' }}>🛠️</div>
      <div className="badge badge-danger" style={{ marginBottom: '12px' }}>ERROR 500 • UNEXPECTED ISSUE</div>
      <h1 style={{ fontSize: '2.4rem', fontWeight: '900', marginBottom: '12px', color: 'var(--text-dark)' }}>
        500 - Match Interrupted!
      </h1>
      <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', lineHeight: '1.7', marginBottom: '24px' }}>
        Something unexpected occurred while rendering this view. Our error monitor logged the event so it can be resolved cleanly.
      </p>

      {error?.message && (
        <div
          style={{
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            padding: '12px 16px',
            borderRadius: '10px',
            fontSize: '0.85rem',
            marginBottom: '26px',
            wordBreak: 'break-word'
          }}
        >
          <strong>Diagnostic Details:</strong> {error.message}
        </div>
      )}

      <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => (onReset ? onReset() : window.location.reload())}
          className="btn btn-primary"
        >
          Reload Application ↻
        </button>
        <Link to="/" className="btn btn-outline-dark">
          Back to Home 🏠
        </Link>
        <Link to="/contact" className="btn btn-outline-dark">
          Contact Support ✉️
        </Link>
      </div>
    </div>
  );
};

export default ServerError;
