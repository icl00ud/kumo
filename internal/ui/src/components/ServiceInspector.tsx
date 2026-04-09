import { useState, useMemo } from "react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface ServiceInspectorProps {
  serviceName: string | null
  data: any
  error: string | null
  isLoading: boolean
  onClose: () => void
}

// Helper to render an auto-discovered table
const AutoTable = ({ data }: { data: any[] }) => {
  if (!Array.isArray(data) || data.length === 0) {
    return <div className="p-4 text-muted-foreground text-sm">No items found.</div>
  }

  // Auto-discover columns based on the first item
  const firstItem = data[0]
  const columns = Object.keys(firstItem).filter(key => {
    const val = firstItem[key]
    // Filter out complex nested objects for clean top-level view
    return typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean' || val === null
  })

  // Fallback if no simple properties exist
  if (columns.length === 0) {
    return <pre className="p-4 text-xs overflow-auto">{JSON.stringify(data, null, 2)}</pre>
  }

  return (
    <div className="rounded-md border border-kumo-border overflow-hidden">
      <Table>
        <TableHeader className="bg-kumo-panel/50">
          <TableRow className="border-kumo-border hover:bg-transparent">
            {columns.map((col) => (
              <TableHead key={col} className="font-mono text-xs text-kumo-highlight">{col}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row, i) => (
            <TableRow key={i} className="border-kumo-border hover:bg-kumo-panel">
              {columns.map((col) => (
                <TableCell key={`${i}-${col}`} className="font-mono text-xs">
                  {typeof row[col] === 'boolean' 
                    ? (row[col] ? 'true' : 'false') 
                    : row[col]?.toString() || '-'}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function ServiceInspector({ serviceName, data, error, isLoading, onClose }: ServiceInspectorProps) {
  // Try to find arrays in the response to turn into tabs
  const lists = useMemo(() => {
    if (!data || typeof data !== 'object') return []
    
    const result: { name: string, items: any[] }[] = []
    
    Object.entries(data).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        result.push({ name: key, items: value })
      }
    })
    
    return result
  }, [data])

  return (
    <Sheet open={!!serviceName} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-2xl lg:max-w-3xl border-l-kumo-border bg-kumo-bg text-kumo-text p-0 flex flex-col sm:max-w-[700px] gap-0">
        <div className="p-6 border-b border-kumo-border bg-kumo-panel">
          <SheetHeader>
            <SheetTitle className="font-heading text-3xl font-bold text-kumo-highlight uppercase tracking-wider text-left">
              {serviceName || 'INSPECT'}
            </SheetTitle>
            <SheetDescription className="font-mono text-xs text-kumo-text tracking-[0.2em] text-left">
              // INTERNAL_STATE_INSPECTION
            </SheetDescription>
          </SheetHeader>
        </div>

        <ScrollArea className="flex-1 w-full">
          <div className="p-6">
            {isLoading && (
              <div className="flex justify-center items-center py-12 text-kumo-active animate-pulse font-mono text-sm">
                [ FETCHING_STATE_DATA... ]
              </div>
            )}

            {error && (
              <div className="text-red-400 bg-red-900/10 border border-red-900/50 p-4 font-mono text-xs">
                {"> ERROR: "}{error}<br/><br/>
                {"> NOT_IMPLEMENTED: This service might not return a standard format or failed to load."}
              </div>
            )}

            {data && !isLoading && !error && (
              <div className="mt-4">
                {lists.length > 0 ? (
                  <Tabs defaultValue={lists[0].name} className="w-full">
                    <TabsList className="bg-kumo-panel border border-kumo-border rounded-none h-auto p-0 w-full justify-start overflow-x-auto flex-nowrap custom-scrollbar">
                      {lists.map((list) => (
                        <TabsTrigger 
                          key={list.name} 
                          value={list.name}
                          className="rounded-none font-mono text-xs uppercase px-4 py-2 data-[state=active]:bg-kumo-active/10 data-[state=active]:text-kumo-active data-[state=active]:border-b-2 data-[state=active]:border-kumo-active border-b-2 border-transparent transition-all"
                        >
                          {list.name} ({list.items.length})
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    
                    <div className="mt-4">
                      {lists.map((list) => (
                        <TabsContent key={list.name} value={list.name} className="m-0 focus-visible:outline-none">
                           <AutoTable data={list.items} />
                        </TabsContent>
                      ))}
                    </div>
                  </Tabs>
                ) : (
                  // Fallback for non-array responses (like raw storage dumps)
                  <pre className="text-kumo-text text-xs whitespace-pre-wrap break-words leading-relaxed font-mono bg-kumo-panel p-4 border border-kumo-border rounded-md">
                    {JSON.stringify(data, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
          <ScrollBar />
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}
