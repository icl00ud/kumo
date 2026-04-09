import { useMemo, useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download, Folder, File, ArrowLeft } from "lucide-react"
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
  const [selectedBucket, setSelectedBucket] = useState<string | null>(null)
  const [selectedQueue, setSelectedQueue] = useState<string | null>(null)

  // Reset selected bucket when service changes or modal closes
  useEffect(() => {
    setSelectedBucket(null)
    setSelectedQueue(null)
  }, [serviceName])

  const s3Buckets = useMemo(() => {
    if (serviceName !== "s3") {
      return [] as any[]
    }

    if (Array.isArray(data)) {
      return data
    }

    if (data && typeof data === "object" && Array.isArray((data as { buckets?: any[] }).buckets)) {
      return (data as { buckets: any[] }).buckets
    }

    return [] as any[]
  }, [data, serviceName])

  const sqsQueues = useMemo(() => {
    if (serviceName !== "sqs") {
      return [] as any[]
    }

    if (data && typeof data === "object" && Array.isArray((data as { queues?: any[] }).queues)) {
      return (data as { queues: any[] }).queues
    }

    if (Array.isArray(data)) {
      return data
    }

    return [] as any[]
  }, [data, serviceName])

  // Try to find arrays in the response to turn into tabs
  const lists = useMemo(() => {
    if (!data || typeof data !== 'object') return []
    
    // For S3, data might be an array of buckets directly
    if (serviceName === 's3' && Array.isArray(data)) {
      return []
    }
    
    const result: { name: string, items: any[] }[] = []
    
    Object.entries(data).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        result.push({ name: key, items: value })
      }
    })
    
    return result
  }, [data, serviceName])

  return (
    <Dialog open={!!serviceName} onOpenChange={(open: boolean) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[85vh] bg-kumo-bg text-kumo-text p-0 flex flex-col gap-0 border-kumo-border overflow-hidden">
        <div className="p-6 border-b border-kumo-border bg-kumo-panel">
          <DialogHeader>
            <DialogTitle className="font-heading text-3xl font-bold text-kumo-highlight uppercase tracking-wider text-left">
              {serviceName || 'INSPECT'}
            </DialogTitle>
            <DialogDescription className="font-mono text-xs text-kumo-text tracking-[0.2em] text-left">
              // INTERNAL_STATE_INSPECTION
            </DialogDescription>
          </DialogHeader>
        </div>

        <ScrollArea className="flex-1 w-full h-full">
          <div className="p-6">
            {isLoading && (
              <div className="flex justify-center items-center py-12 text-kumo-active animate-pulse font-mono text-sm">
                [ FETCHING_STATE_DATA... ]
              </div>
            )}

            {error && (
              <div className="text-red-400 bg-red-900/10 border border-red-900/50 p-4 font-mono text-xs mb-4">
                {"> ERROR: "}{error}<br/><br/>
                {"> NOT_IMPLEMENTED: This service might not return a standard format or failed to load."}
              </div>
            )}

            {data && !isLoading && !error && (
              <div className="mt-2">
                {serviceName === 's3' ? (
                  !selectedBucket ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {s3Buckets.map((bucket: any) => (
                        <Card 
                          key={bucket.name || bucket.Name} 
                          className="cursor-pointer hover:border-kumo-active transition-colors bg-kumo-panel border-kumo-border"
                          onClick={() => setSelectedBucket(bucket.name || bucket.Name)}
                        >
                          <CardHeader className="pb-2">
                            <CardTitle className="flex items-center text-kumo-highlight text-lg">
                              <Folder className="w-5 h-5 mr-2" />
                              {bucket.name || bucket.Name}
                            </CardTitle>
                            <CardDescription className="text-kumo-text font-mono text-xs">
                              {bucket.objects?.length || bucket.Objects?.length || 0} objects
                            </CardDescription>
                          </CardHeader>
                        </Card>
                      ))}
                      {s3Buckets.length === 0 && (
                        <div className="col-span-full p-4 text-muted-foreground text-sm font-mono border border-kumo-border border-dashed rounded-md text-center">
                          No buckets found.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setSelectedBucket(null)}
                        className="text-kumo-text hover:text-kumo-highlight font-mono text-xs"
                      >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        BACK TO BUCKETS
                      </Button>
                      
                      <div className="rounded-md border border-kumo-border overflow-hidden">
                        <Table>
                          <TableHeader className="bg-kumo-panel/50">
                            <TableRow className="border-kumo-border hover:bg-transparent">
                              <TableHead className="font-mono text-xs text-kumo-highlight">Key</TableHead>
                              <TableHead className="font-mono text-xs text-kumo-highlight">Size</TableHead>
                              <TableHead className="font-mono text-xs text-kumo-highlight">Last Modified</TableHead>
                              <TableHead className="font-mono text-xs text-kumo-highlight text-right">Action</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {(() => {
                              const bucket = s3Buckets.find((b: any) => (b.name || b.Name) === selectedBucket)
                              const objects = bucket?.objects || bucket?.Objects || []
                              
                              if (objects.length === 0) {
                                return (
                                  <TableRow className="border-kumo-border hover:bg-kumo-panel">
                                    <TableCell colSpan={4} className="text-center font-mono text-xs text-muted-foreground py-8">
                                      Bucket is empty.
                                    </TableCell>
                                  </TableRow>
                                )
                              }
                              
                              return objects.map((obj: any, i: number) => (
                                <TableRow key={i} className="border-kumo-border hover:bg-kumo-panel">
                                  <TableCell className="font-mono text-xs flex items-center">
                                    <File className="w-3 h-3 mr-2 text-kumo-text" />
                                    {obj.key || obj.Key}
                                  </TableCell>
                                  <TableCell className="font-mono text-xs">
                                    {obj.size || obj.Size}
                                  </TableCell>
                                  <TableCell className="font-mono text-xs">
                                    {obj.lastModified || obj.LastModified}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Button asChild variant="outline" size="sm" className="h-7 text-xs font-mono bg-transparent border-kumo-border hover:bg-kumo-active/20 hover:text-kumo-active">
                                      <a href={`/${selectedBucket}/${obj.key || obj.Key}`} download>
                                        <Download className="w-3 h-3 mr-2" /> Download
                                      </a>
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))
                            })()}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  )
                ) : serviceName === 'sqs' ? (
                  !selectedQueue ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {sqsQueues.map((queue: any) => {
                        const queueName = queue.name || queue.Name
                        const visibleMessages = queue.visibleMessages || queue.VisibleMessages || []
                        const inflightMessages = queue.inflightMessages || queue.InflightMessages || []

                        return (
                          <Card
                            key={queueName}
                            className="cursor-pointer hover:border-kumo-active transition-colors bg-kumo-panel border-kumo-border"
                            onClick={() => setSelectedQueue(queueName)}
                          >
                            <CardHeader className="pb-2">
                              <CardTitle className="flex items-center text-kumo-highlight text-lg">
                                <File className="w-5 h-5 mr-2" />
                                {queueName}
                              </CardTitle>
                              <CardDescription className="text-kumo-text font-mono text-xs">
                                {visibleMessages.length} visible / {inflightMessages.length} inflight
                              </CardDescription>
                            </CardHeader>
                          </Card>
                        )
                      })}
                      {sqsQueues.length === 0 && (
                        <div className="col-span-full p-4 text-muted-foreground text-sm font-mono border border-kumo-border border-dashed rounded-md text-center">
                          No queues found.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedQueue(null)}
                        className="text-kumo-text hover:text-kumo-highlight font-mono text-xs"
                      >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        BACK TO QUEUES
                      </Button>

                      {(() => {
                        const queue = sqsQueues.find((q: any) => (q.name || q.Name) === selectedQueue)
                        const visibleMessages = queue?.visibleMessages || queue?.VisibleMessages || []
                        const inflightMessages = queue?.inflightMessages || queue?.InflightMessages || []

                        const renderMessagesTable = (title: string, messages: any[]) => (
                          <div className="rounded-md border border-kumo-border overflow-hidden mb-4">
                            <div className="px-4 py-2 font-mono text-xs text-kumo-highlight border-b border-kumo-border bg-kumo-panel/70">
                              {title} ({messages.length})
                            </div>
                            <Table>
                              <TableHeader className="bg-kumo-panel/50">
                                <TableRow className="border-kumo-border hover:bg-transparent">
                                  <TableHead className="font-mono text-xs text-kumo-highlight">Message ID</TableHead>
                                  <TableHead className="font-mono text-xs text-kumo-highlight">Body</TableHead>
                                  <TableHead className="font-mono text-xs text-kumo-highlight">Receives</TableHead>
                                  <TableHead className="font-mono text-xs text-kumo-highlight">Sent</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {messages.length === 0 ? (
                                  <TableRow className="border-kumo-border hover:bg-kumo-panel">
                                    <TableCell colSpan={4} className="text-center font-mono text-xs text-muted-foreground py-8">
                                      No messages.
                                    </TableCell>
                                  </TableRow>
                                ) : (
                                  messages.map((msg: any) => (
                                    <TableRow key={msg.messageId || msg.MessageID} className="border-kumo-border hover:bg-kumo-panel">
                                      <TableCell className="font-mono text-xs">{msg.messageId || msg.MessageID}</TableCell>
                                      <TableCell className="font-mono text-xs break-all">{msg.body || msg.Body}</TableCell>
                                      <TableCell className="font-mono text-xs">{msg.receiveCount || msg.ReceiveCount || msg.approximateReceiveCount || msg.ApproximateReceiveCount || 0}</TableCell>
                                      <TableCell className="font-mono text-xs">{msg.sentTimestamp || msg.SentTimestamp || "-"}</TableCell>
                                    </TableRow>
                                  ))
                                )}
                              </TableBody>
                            </Table>
                          </div>
                        )

                        return (
                          <>
                            {renderMessagesTable("VISIBLE", visibleMessages)}
                            {renderMessagesTable("INFLIGHT", inflightMessages)}
                          </>
                        )
                      })()}
                    </div>
                  )
                ) : lists.length > 0 ? (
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
                  <pre className="text-kumo-text text-xs whitespace-pre-wrap break-words leading-relaxed font-mono bg-kumo-panel p-4 border border-kumo-border rounded-md max-h-[60vh] overflow-y-auto">
                    {JSON.stringify(data, null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
          <ScrollBar />
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
