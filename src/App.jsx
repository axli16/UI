import { useState, useCallback, useEffect, Suspense } from 'react'
import componentModules from './components'
import './App.css'

function VinylDisk({ color }) {
  return (
    <div className="vinyl">
      <div className="vinyl-outer" />
      <div className="vinyl-groove">
        <div />
      </div>
      <div className="vinyl-label" style={{ background: color }} />
      <div className="vinyl-shine" />
    </div>
  )
}

function NowPlaying() {
  return (
    <div className="now-playing">
      <div className="now-playing-bars">
        <div className="now-playing-bar" />
        <div className="now-playing-bar" />
        <div className="now-playing-bar" />
        <div className="now-playing-bar" />
      </div>
      <span className="now-playing-label">Now Playing</span>
    </div>
  )
}

function LoadingFallback() {
  return (
    <div className="preview-loading">
      <div className="preview-loading-spinner" />
      <span className="preview-loading-text">Loading component...</span>
    </div>
  )
}

function DiskCard({ item, index, isActive, onClick }) {
  return (
    <div
      id={`disk-card-${item.id}`}
      className={`disk-card ${isActive ? 'active' : ''}`}
      onClick={onClick}
      style={{
        '--card-color': item.color,
      }}
    >
      <div
        className="disk-card"
        style={{
          display: 'contents',
        }}
      >
        <VinylDisk color={item.color} />
        <div className="disk-info">
          <div className="disk-name" style={{ color: isActive ? item.color : undefined }}>
            {item.name}
          </div>
          <div className="disk-desc">{item.description}</div>
          {isActive ? (
            <NowPlaying />
          ) : (
            <div className="disk-number">
              {String(index + 1).padStart(2, '0')} / {String(componentModules.length).padStart(2, '0')}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0)
  const activeComponent = componentModules[activeIndex]
  const ActiveScene = activeComponent.component

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % componentModules.length)
  }, [])

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + componentModules.length) % componentModules.length)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault()
        goNext()
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault()
        goPrev()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [goNext, goPrev])

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="logo">
          <div className="logo-icon">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="logo-text">ThreeJS Vault</span>
          <span className="logo-badge">CATALOG</span>
        </div>
        <div className="header-meta">
          <span className="component-count">{componentModules.length} components</span>
        </div>
      </header>

      {/* Main Content */}
      <div className="main-content">
        {/* Preview Panel */}
        <div className="preview-panel">
          <div className="preview-container">
            <div className="preview-canvas" key={activeComponent.id}>
              <Suspense fallback={<LoadingFallback />}>
                <ActiveScene />
              </Suspense>
            </div>
          </div>

          {/* Tonearm decoration */}
          <div className="tonearm-decoration">
            <div className="tonearm-dot" />
            <div className="tonearm-line" />
          </div>

          {/* Info Overlay */}
          <div className="info-overlay" key={`info-${activeComponent.id}`}>
            <div className="info-details">
              <h1 className="info-title" style={{ color: activeComponent.color }}>
                {activeComponent.name}
              </h1>
              <p className="info-description">{activeComponent.description}</p>
              <div className="info-tags">
                {activeComponent.tags.map((tag) => (
                  <span key={tag} className="info-tag">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="info-controls">
              <button id="nav-prev" className="nav-button" onClick={goPrev} aria-label="Previous component">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button id="nav-next" className="nav-button" onClick={goNext} aria-label="Next component">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Disk Selector Sidebar */}
        <aside className="disk-sidebar">
          <div className="sidebar-header">
            <div className="sidebar-title">Collection</div>
            <div className="sidebar-subtitle">Select a component to preview</div>
          </div>

          <div className="disk-list">
            {componentModules.map((item, index) => (
              <DiskCard
                key={item.id}
                item={item}
                index={index}
                isActive={index === activeIndex}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>

          <div className="keyboard-hints">
            <div className="key-hint">
              <span className="key-badge">↑↓</span>
              <span>Navigate</span>
            </div>
            <div className="key-hint">
              <span className="key-badge">← →</span>
              <span>Browse</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
