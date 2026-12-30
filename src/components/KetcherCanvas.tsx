import React, { useMemo } from 'react';
import { Editor } from 'ketcher-react';
import { StandaloneStructServiceProvider } from 'ketcher-standalone';
import type { Ketcher } from 'ketcher-core';
import 'ketcher-react/dist/index.css';

interface KetcherCanvasProps {
  onInit: (ketcher: Ketcher) => void;
  onError: (message: string) => void;
}

const KetcherErrorFallback: React.FC<{ message?: string }> = ({ message }) => (
  <div className="csl-error-banner" role="alert">
    Ketcher error: {message || 'Unknown editor error'}
  </div>
);

export const KetcherCanvas: React.FC<KetcherCanvasProps> = ({ onInit, onError }) => {
  const structServiceProvider = useMemo(() => new StandaloneStructServiceProvider(), []);

  return (
    <div className="csl-ketcher-wrap" data-testid="ketcher-container">
      <Editor
        staticResourcesUrl="./"
        structServiceProvider={structServiceProvider}
        disableMacromoleculesEditor={true}
        errorHandler={(msg: string) => {
          onError(msg);
        }}
        onInit={(ketcher: Ketcher) => {
          onInit(ketcher);
        }}
      />
      <span style={{ display: 'none' }}>
        <KetcherErrorFallback />
      </span>
    </div>
  );
};
