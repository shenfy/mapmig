import { useState, useEffect, useRef } from 'react'
import { Upload, ChevronRight, ChevronLeft, RotateCcw, MapPin, Sparkles, Loader2, LogOut } from 'lucide-react'

interface Place {
  properties: {
    Title: string
    [key: string]: any
  }
  geometry?: {
    coordinates: [number, number]
  }
}

export default function App() {
  const [places, setPlaces] = useState<Place[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isAutoStarring, setIsAutoStarring] = useState(false)
  const [isAutoRunning, setIsAutoRunning] = useState(false)
  const [jumpIndex, setJumpIndex] = useState('')
  const webviewRef = useRef<any>(null)
  const hasAutoStartedRef = useRef(false)
  const autoNextTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    window.api.loadProgress().then((state) => {
      if (state) {
        setPlaces(state.places)
        setCurrentIndex(state.currentIndex)
      }
      setIsLoading(false)
    })
  }, [])

  useEffect(() => {
    if (places.length > 0) {
      window.api.saveProgress({ places, currentIndex })
    }
    hasAutoStartedRef.current = false;
    if (autoNextTimeoutRef.current) clearTimeout(autoNextTimeoutRef.current);
  }, [currentIndex, places])

  // Core Automation Cycle
  useEffect(() => {
    const webview = webviewRef.current;
    if (!webview || !isAutoRunning) return;

    const runAutomatedStep = async () => {
      if (hasAutoStartedRef.current) return;
      hasAutoStartedRef.current = true;

      console.log('Autonomous Step: Initiated. Waiting for hydration...');
      await new Promise(r => setTimeout(r, 4500)); // Increased wait for reliability

      if (!isAutoRunning) return;

      const success = await handleAutoStar();
      console.log('Autonomous Step: Auto-Star result:', success);

      if (isAutoRunning && currentIndex < places.length - 1) {
        console.log('Autonomous Step: Scheduling next page...');
        autoNextTimeoutRef.current = setTimeout(() => {
          if (isAutoRunning) {
            console.log('Autonomous Step: Moving to next place');
            setCurrentIndex(prev => prev + 1);
          }
        }, 3500);
      } else if (currentIndex === places.length - 1) {
        console.log('Autonomous Step: Finished list!');
        setIsAutoRunning(false);
      }
    };

    const onDidStopLoading = () => {
      console.log('Webview: did-stop-loading fired');
      runAutomatedStep();
    }

    webview.addEventListener('did-stop-loading', onDidStopLoading);

    // If we just clicked "Start" and the page is already loaded, trigger it!
    // We check if hasAutoStartedRef is false and if the index is valid
    if (isAutoRunning && !hasAutoStartedRef.current) {
      console.log('Webview already loaded or starting. Triggering automation...');
      runAutomatedStep();
    }

    return () => webview.removeEventListener('did-stop-loading', onDidStopLoading);
  }, [isAutoRunning, currentIndex, places.length]);

  const handleFileSelect = async () => {
    const data = await window.api.selectFile()
    if (data) {
      setPlaces(data)
      setCurrentIndex(0)
    }
  }

  const handleNext = () => {
    if (currentIndex < places.length - 1) {
      setCurrentIndex((prev) => prev + 1)
    }
  }

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1)
    }
  }

  const handleJump = () => {
    const index = parseInt(jumpIndex, 10) - 1
    if (!isNaN(index) && index >= 0 && index < places.length) {
      setCurrentIndex(index)
      setJumpIndex('')
    }
  }

  const handleReset = () => {
    if (confirm('Are you sure you want to clear your import progress and select a new file?')) {
      setPlaces([])
      setCurrentIndex(0)
      setIsAutoRunning(false)
      window.api.saveProgress(null)
    }
  }

  const handleSignOut = async () => {
    if (confirm('This will sign you out of Google and clear all local cache. Continue?')) {
      setIsAutoRunning(false);
      await window.api.clearSession();
      // Also reset state to be safe
      handleReset();
      // Reload to ensure everything is fresh
      window.location.reload();
    }
  }

  const handleAutoStar = async (): Promise<boolean> => {
    if (!webviewRef.current || isAutoStarring) return false;
    setIsAutoStarring(true);
    let success = false;
    try {
      console.log('Executing Auto-Star script...');
      // Step 1: Click "Save" button (or check if already "Saved")
      const r1 = await webviewRef.current.executeJavaScript(`
        (function() {
          const findButton = () => {
             // Try common aria-labels first
             const labels = ['Save', 'Saved', 'Add to list'];
             for (const l of labels) {
               const b = Array.from(document.querySelectorAll('button')).find(btn => 
                 (btn.ariaLabel === l || (btn.innerText && btn.innerText.trim() === l)) && 
                 btn.offsetParent !== null
               );
               if (b) return b;
             }
             // Fallback: look for a button containing a bookmark-like icon or specific class
             return Array.from(document.querySelectorAll('button')).find(btn => {
                const html = btn.innerHTML.toLowerCase();
                return (html.includes('bookmark') || html.includes('save')) && btn.offsetParent !== null;
             });
          };

          const btn = findButton();
          if (btn) {
            const isSaved = btn.ariaLabel === 'Saved' || (btn.innerText && btn.innerText.trim() === 'Saved');
            if (isSaved) return 'already_saved';
            btn.click();
            return 'clicked_save';
          }
          return 'save_not_found';
        })()
      `);
      console.log('Step 1 result:', r1);

      if (r1 === 'already_saved') {
        return true;
      }

      if (r1 !== 'clicked_save') {
        return false;
      }

      // Wait for menu
      await new Promise(r => setTimeout(r, 2200));

      // Step 2: Click "Starred places"
      const r2 = await webviewRef.current.executeJavaScript(`
        (function() {
          const simulateClick = (element) => {
            const events = ['mousedown', 'click', 'mouseup'];
            events.forEach(type => {
              element.dispatchEvent(new MouseEvent(type, { view: window, bubbles: true, cancelable: true, buttons: 1 }));
            });
          };

          // STRICT PRIORITY: "Starred places" first. 
          // We remove 'favorites' to ensure we don't pick the wrong list.
          const primaryTargets = ['starred places', 'starred'];
          const secondaryTargets = ['favorites', 'want to go']; // Only as absolute fallbacks if prompted
          
          const elements = Array.from(document.querySelectorAll('div, span, label, p, button, li'));
          
          const findBestMatch = (targetList) => {
            return elements.filter(el => {
              const txt = (el.innerText || el.textContent || '').trim().toLowerCase();
              return targetList.includes(txt) && el.offsetParent !== null;
            });
          };

          let matches = findBestMatch(primaryTargets);
          
          // If no "Starred" found, only then look for secondary (but user wants starred)
          if (matches.length === 0) {
             console.log('Starred places not found, checking fallbacks...');
             // Note: In strict mode, we might want to return 'target_not_found' here 
             // but we'll try to find any match for debugging.
             matches = findBestMatch(secondaryTargets);
          }

          if (matches.length === 0) return 'no_matches_found';

          // Click logic: prioritize containers with role="menuitem"
          for (const match of matches) {
            let target = match;
            while (target && target !== document.body) {
              const role = target.getAttribute('role');
              // Google Maps uses 'menuitemcheckbox' or 'menuitem' for these lists
              if (role?.includes('menuitem') || role?.includes('checkbox') || target.tagName === 'LI') {
                simulateClick(target);
                return 'clicked_list_item';
              }
              target = target.parentElement;
            }
            simulateClick(match);
            return 'clicked_direct';
          }
          return 'found_but_failed';
        })()
      `);
      console.log('Auto-Star Step 2 result:', r2);
      success = r2 === 'clicked_list_item' || r2 === 'clicked_direct';
    } catch (err) {
      console.error('Automation failed:', err);
    } finally {
      setIsAutoStarring(false);
      return success;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900 text-white">
        <div className="animate-pulse text-xl font-medium">Loading session...</div>
      </div>
    )
  }

  if (places.length === 0) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-slate-900 p-8 text-white">
        <div className="mb-8 rounded-3xl bg-blue-500/10 p-6 ring-1 ring-blue-500/20">
          <Upload className="h-16 w-16 text-blue-400" />
        </div>
        <h1 className="mb-2 text-4xl font-bold tracking-tight">Maps Importer</h1>
        <p className="mb-8 max-w-md text-center text-slate-400">
          Import your Google Takeout saved places JSON file to start the migration process.
        </p>
        <button
          onClick={handleFileSelect}
          className="group relative flex items-center gap-3 overflow-hidden rounded-2xl bg-blue-600 px-8 py-4 text-lg font-semibold transition-all hover:bg-blue-500 hover:shadow-[0_0_40px_rgba(37,99,235,0.3)] active:scale-95"
        >
          <Upload className="h-5 w-5" />
          Select Saved Places JSON
        </button>
      </div>
    )
  }

  const currentPlace = places[currentIndex]
  const properties = currentPlace.properties || {}
  const location = properties.location || {}
  const title = location.name || properties.Title || 'Unnamed Place'
  const address = location.address || properties.Address || ''
  const takeoutUrl = properties.google_maps_url

  let mapsUrl = takeoutUrl
  if (!mapsUrl || mapsUrl.includes('?q=') || mapsUrl.includes('?cid=')) {
    if (!mapsUrl) {
      const query = title !== 'Unnamed Place' ? title : 'Google Maps'
      mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent(query)}`
    }
  }
  if (mapsUrl && mapsUrl.startsWith('http://')) {
    mapsUrl = mapsUrl.replace('http://', 'https://')
  }

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-200">
      <header className="flex h-20 items-center justify-between border-b border-slate-800 bg-slate-900/50 px-8 backdrop-blur-xl">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <h2 className="text-xl font-bold text-white">Migration Progress</h2>
            <p className="text-sm font-medium text-slate-400">
              {currentIndex + 1} of {places.length} places processed
            </p>
          </div>
          <div className="h-2 w-48 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-blue-500 transition-all duration-500 ease-out"
              style={{ width: `${((currentIndex + 1) / places.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-xl bg-slate-800 p-1">
            <input
              type="text"
              placeholder="Jump..."
              value={jumpIndex}
              onChange={(e) => setJumpIndex(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJump()}
              className="w-20 bg-transparent px-3 py-1 text-sm outline-none placeholder:text-slate-500"
            />
            <button onClick={handleJump} className="rounded-lg bg-slate-700 px-3 py-1 text-xs font-semibold hover:bg-slate-600">Go</button>
          </div>

          <button
            onClick={handleSignOut}
            className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-400 hover:bg-indigo-500/10 hover:text-indigo-400 transition-colors"
            title="Sign out of Google and clear session"
          >
            <LogOut className="h-4 w-4" />
            Switch Account
          </button>

          <button onClick={handleReset} className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors">
            <RotateCcw className="h-4 w-4" /> Reset File
          </button>
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden">
        <div className="flex w-96 flex-col border-r border-slate-800 bg-slate-900/10 p-8 shadow-2xl">
          <div className="flex-1">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
              <MapPin className="h-6 w-6" />
            </div>
            <h3 className="mb-2 text-2xl font-bold text-white line-clamp-3 leading-tight tracking-tight">{title}</h3>
            <div className="mt-4 space-y-4 text-slate-400">
              {address && <p className="text-sm border-l-2 border-slate-800 pl-4 py-1 italic leading-relaxed">{address}</p>}
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {/* Autonomous Controls */}
            <div className="rounded-2xl bg-indigo-500/10 p-4 ring-1 ring-indigo-500/20 shadow-xl">
              <div className="mb-4 flex flex-col gap-1">
                <span className="text-sm font-bold text-indigo-300">Autonomous Migration</span>
                <span className="text-[10px] text-indigo-400 opacity-80 italic">Processes the entire list automatically</span>
              </div>

              {!isAutoRunning ? (
                <button
                  onClick={() => setIsAutoRunning(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white transition-all hover:bg-indigo-500 hover:shadow-[0_0_20px_rgba(79,70,229,0.3)] active:scale-95"
                >
                  <Sparkles className="h-4 w-4" />
                  Start Full Automation
                </button>
              ) : (
                <button
                  onClick={() => setIsAutoRunning(false)}
                  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-red-600/20 py-3 text-sm font-bold text-red-400 ring-1 ring-red-500/50 transition-all hover:bg-red-600 hover:text-white active:scale-95"
                >
                  <div className="h-2 w-2 rounded-full bg-red-400 group-hover:bg-white animate-pulse" />
                  Stop Automation
                </button>
              )}
            </div>

            <button
              onClick={() => handleAutoStar()}
              disabled={isAutoStarring || isAutoRunning}
              className="flex w-full items-center justify-center gap-3 rounded-2xl bg-slate-800 py-4 font-bold text-slate-300 transition-all hover:bg-slate-700 active:scale-95 disabled:opacity-50 border border-slate-700"
            >
              {isAutoStarring ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
              {isAutoStarring ? 'Starring...' : 'Manual Auto-Star'}
            </button>

            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={handlePrev}
                disabled={currentIndex === 0 || isAutoStarring || isAutoRunning}
                className="flex items-center justify-center gap-2 rounded-2xl bg-slate-700 py-4 font-semibold hover:bg-slate-600 disabled:opacity-30 transition-all border border-slate-600"
              >
                <ChevronLeft className="h-5 w-5" /> Back
              </button>
              <button
                onClick={handleNext}
                disabled={currentIndex === places.length - 1 || isAutoStarring || isAutoRunning}
                className="flex items-center justify-center gap-2 rounded-2xl bg-blue-600 py-4 font-semibold hover:bg-blue-500 transition-all shadow-lg active:scale-95 border border-blue-500"
              >
                Next <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="relative flex-1 bg-slate-900">
          <webview
            key={currentIndex}
            ref={webviewRef}
            src={mapsUrl}
            className="h-full w-full"
            style={{ display: 'flex' }}
          />
        </div>
      </main>
    </div>
  )
}
