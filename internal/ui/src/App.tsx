import { useState, useEffect } from 'react'
import { Search } from 'lucide-react'
import { ServiceInspector } from './components/ServiceInspector'
import { Input } from './components/ui/input'
import { Badge } from './components/ui/badge'

interface Service {
  name: string
  isActive: boolean
  requestCount?: number
  errorCount?: number
}

function App() {
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState<'ALL' | 'ACTIVE' | 'IDLE'>('ALL')
  
  // Inspection state
  const [inspecting, setInspecting] = useState<string | null>(null)
  const [inspectData, setInspectData] = useState<any>(null)
  const [inspectError, setInspectError] = useState<string | null>(null)
  const [inspectLoading, setInspectLoading] = useState(false)

  useEffect(() => {
    const fetchData = () => {
      fetch('/_kumo/api/state')
        .then(res => res.json())
        .then((data: Service[]) => {
          data.sort((a, b) => {
            if (a.isActive && !b.isActive) return -1
            if (!a.isActive && b.isActive) return 1
            return a.name.localeCompare(b.name)
          })
          setServices(data)
          setLoading(false)
        })
        .catch(err => {
          console.error("Failed to load state", err)
        })
    }
    
    fetchData()
    const interval = setInterval(fetchData, 2000)
    return () => clearInterval(interval)
  }, [])

  const openInspect = (serviceName: string) => {
    setInspecting(serviceName)
    setInspectLoading(true)
    setInspectError(null)
    setInspectData(null)
    
    fetch(`/_kumo/api/inspect/${serviceName}`)
      .then(res => {
        if (res.status === 501) throw new Error("Inspection not implemented for this service yet.")
        if (!res.ok) return res.json().then(err => { throw new Error(err.error || "Unknown error") })
        return res.json()
      })
      .then(data => {
        setInspectData(data)
        setInspectLoading(false)
      })
      .catch(err => {
        setInspectError(err.message)
        setInspectLoading(false)
      })
  }

  const activeCount = services.filter(s => s.isActive).length
  const idleCount = services.length - activeCount

  const filteredServices = services.filter(s => {
    if (!s.name.toLowerCase().includes(search.toLowerCase())) return false
    if (filterType === 'ACTIVE') return s.isActive
    if (filterType === 'IDLE') return !s.isActive
    return true
  })

  return (
    <div className="min-h-screen bg-kumo-bg selection:bg-kumo-active selection:text-kumo-bg relative overflow-x-hidden">
      <div className="max-w-[1600px] mx-auto p-4 md:p-8 relative z-10">
        <header className="flex flex-col md:flex-row md:justify-between md:items-end mb-10 border-b border-kumo-border pb-6 pt-4">
          <div className="mb-6 md:mb-0">
            <div className="flex items-baseline gap-3 mb-2">
              <h1 className="font-heading text-5xl md:text-7xl font-bold text-kumo-highlight tracking-tighter uppercase leading-none">KUMO</h1>
              <span className="font-mono text-kumo-active text-xl md:text-2xl font-bold tracking-widest">_EMU</span>
            </div>
            <p className="font-mono text-xs md:text-sm text-kumo-text tracking-[0.2em] uppercase flex flex-wrap items-center gap-3">
              <span>// Local AWS Emulator</span>
              <span className="hidden md:block h-px w-12 bg-kumo-border"></span>
              <span>SYS_STATE: <span className="text-kumo-active ml-1 animate-pulse">ONLINE</span></span>
            </p>
          </div>
          
          <div className="flex flex-col items-end gap-4 w-full md:w-auto">
            <div className="relative w-full md:w-80 group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-kumo-text" />
              <Input 
                placeholder="QUERY_SERVICES..." 
                value={search}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
                className="w-full bg-kumo-panel border-kumo-border rounded-none py-6 pl-10 font-mono text-xs text-kumo-highlight focus-visible:ring-1 focus-visible:ring-kumo-active focus-visible:border-kumo-active focus-visible:bg-kumo-activeBg transition-all uppercase placeholder:text-kumo-text/50"
              />
            </div>
            <div className="font-mono text-[10px] tracking-widest flex gap-4 md:gap-6 bg-kumo-panel px-4 py-2 border border-kumo-border select-none">
              <button onClick={() => setFilterType('ALL')} className={`transition-colors hover:text-white ${filterType === 'ALL' ? 'text-white border-b border-white pb-0.5' : 'text-kumo-text'}`}>
                TOTAL // <span className="text-kumo-highlight">{services.length.toString().padStart(3, '0')}</span>
              </button>
              <button onClick={() => setFilterType('ACTIVE')} className={`transition-colors hover:text-kumo-active ${filterType === 'ACTIVE' ? 'text-kumo-active border-b border-kumo-active pb-0.5' : 'text-kumo-text'}`}>
                ACTIVE // <span className="text-kumo-active">{activeCount.toString().padStart(3, '0')}</span>
              </button>
              <button onClick={() => setFilterType('IDLE')} className={`transition-colors hover:text-kumo-text/80 ${filterType === 'IDLE' ? 'text-kumo-text/80 border-b border-kumo-text/80 pb-0.5' : 'text-kumo-text/50'}`}>
                IDLE // <span className="text-kumo-text/80">{idleCount.toString().padStart(3, '0')}</span>
              </button>
            </div>
          </div>
        </header>

        <main>
          {loading ? (
            <div className="flex flex-col justify-center items-center h-64 font-mono text-sm tracking-[0.2em]">
              <div className="text-kumo-active mb-4 animate-pulse">[ INITIALIZING_SYSTEM_SCAN... ]</div>
              <div className="w-64 h-1 bg-kumo-border overflow-hidden relative">
                <div className="absolute top-0 left-0 h-full bg-kumo-active w-1/3 animate-[translateX_1s_infinite_alternate]"></div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 md:gap-6">
              {filteredServices.map((s, idx) => {
                const delay = (idx % 25) * 0.03
                return (
                  <div 
                    key={s.name}
                    onClick={() => openInspect(s.name)}
                    className={`service-card cursor-pointer group relative bg-kumo-panel border ${s.isActive ? 'border-kumo-active shadow-[0_0_20px_rgba(0,255,65,0.05)]' : 'border-kumo-border hover:border-kumo-text/40 hover:bg-[#111]'} chamfered p-5 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4`}
                    style={{ animationDelay: `${delay}s`, animationFillMode: 'both' }}
                  >
                    {s.isActive && <div className="scan-overlay"></div>}
                    {s.isActive && <div className="absolute top-0 right-0 w-8 h-8 bg-kumo-active/10 blur-xl rounded-full"></div>}
                    
                    <div className="flex justify-between items-start mb-8 relative z-10">
                      <h3 className={`font-heading text-xl font-semibold uppercase tracking-wider ${s.isActive ? 'text-kumo-highlight' : 'text-kumo-text group-hover:text-kumo-highlight/80'} truncate pr-2`} title={s.name}>
                        {s.name}
                      </h3>
                      <Badge variant="outline" className={`rounded-none text-[9px] tracking-[0.15em] px-2 py-0 h-5 border-0 ${s.isActive ? 'bg-kumo-active text-black font-bold' : 'bg-kumo-bg border-kumo-border text-kumo-text'}`}>
                        {s.isActive ? 'ACTV' : 'IDLE'}
                      </Badge>
                    </div>
                    
                    <div className="space-y-3 font-mono text-[11px] relative z-10">
                      <div className="flex justify-between items-end border-b border-dashed border-kumo-border/50 pb-1.5">
                        <span className="text-kumo-text/60 uppercase tracking-widest">REQ_COUNT</span>
                        <span className={s.isActive ? 'text-kumo-highlight' : 'text-kumo-text/50'}>
                          {(s.requestCount || 0).toString().padStart(6, '0')}
                        </span>
                      </div>
                      <div className="flex justify-between items-end">
                        <span className="text-kumo-text/60 uppercase tracking-widest">ERR_RATE</span>
                        <span className={`${(s.errorCount || 0) > 0 ? 'text-red-400' : 'text-kumo-active/70'}`}>
                          {s.errorCount || 0}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </main>
      </div>
      
      <ServiceInspector 
        serviceName={inspecting}
        data={inspectData}
        error={inspectError}
        isLoading={inspectLoading}
        onClose={() => setInspecting(null)}
      />
    </div>
  )
}

export default App
