'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  FiZap,
  FiDollarSign,
  FiTrendingUp,
  FiTrendingDown,
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiLoader,
  FiMapPin,
  FiTool,
  FiHome,
  FiGrid,
  FiBarChart2,
  FiShield,
  FiActivity,
  FiTarget,
  FiInfo,
  FiTrash2,
  FiChevronRight,
  FiRefreshCw,
  FiLayers,
  FiPercent,
  FiSliders,
  FiHash,
  FiMaximize2,
  FiSend,
  FiDatabase,
  FiCpu
} from 'react-icons/fi'

// ---------------------------------------------------------------------------
// TypeScript interfaces for agent response
// ---------------------------------------------------------------------------

interface PriceBreakdown {
  base_labor_cost: number
  material_cost: number
  urgency_adjustment: number
  property_type_adjustment: number
  overhead_and_profit: number
  subtotal_before_tax: number
  estimated_tax: number
}

interface MarketComparison {
  market_average: number
  market_low: number
  market_high: number
  position: string
}

interface PricingFactors {
  service_type: string
  region: string
  urgency_level: string
  property_type: string
  labor_hours: number
  urgency_multiplier: number
  property_multiplier: number
}

interface PricingRecommendation {
  work_order_summary: string
  recommended_price: number
  confidence_score: number
  price_breakdown: PriceBreakdown
  market_comparison: MarketComparison
  optimization_suggestions: string[]
  risk_flags: string[]
  pricing_factors: PricingFactors
}

interface HistoryEntry {
  id: string
  timestamp: string
  serviceType: string
  region: string
  result: PricingRecommendation
}

interface FormState {
  serviceType: string
  region: string
  scopeOfWork: string
  laborHours: string
  materials: string
  urgencyLevel: string
  propertyType: string
  squareFootage: string
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const AGENT_ID = '699d3a5f959192940d64b7fb'

const SERVICE_TYPES = [
  'HVAC',
  'Plumbing',
  'Electrical',
  'General Maintenance',
  'Roofing',
  'Painting',
  'Landscaping',
  'Other'
]

const REGIONS = [
  'Northeast US',
  'Southeast US',
  'Midwest US',
  'Southwest US',
  'West Coast US',
  'Pacific Northwest US'
]

const URGENCY_LEVELS = ['Standard', 'Urgent', 'Emergency']
const PROPERTY_TYPES = ['Residential', 'Commercial', 'Industrial']

const SAMPLE_FORM: FormState = {
  serviceType: 'HVAC',
  region: 'Northeast US',
  scopeOfWork: 'Complete HVAC system inspection and repair for a 3-story commercial office building. Replace faulty compressor unit, repair ductwork in zones 2 and 4, and perform full refrigerant recharge. Include thermostat recalibration for all 12 zones.',
  laborHours: '24',
  materials: 'Compressor unit (5-ton), R-410A refrigerant (25 lbs), duct sealing materials, replacement dampers (x4), thermostat wiring kit, air filters (x24), insulation tape',
  urgencyLevel: 'Urgent',
  propertyType: 'Commercial',
  squareFootage: '15000'
}

const SAMPLE_RESULT: PricingRecommendation = {
  work_order_summary: 'Complete HVAC system inspection and repair for a 3-story commercial office building including compressor replacement, ductwork repair, and thermostat recalibration across 12 zones.',
  recommended_price: 8750.00,
  confidence_score: 87,
  price_breakdown: {
    base_labor_cost: 3600.00,
    material_cost: 2850.00,
    urgency_adjustment: 645.00,
    property_type_adjustment: 430.00,
    overhead_and_profit: 905.25,
    subtotal_before_tax: 8430.25,
    estimated_tax: 319.75
  },
  market_comparison: {
    market_average: 9200.00,
    market_low: 6800.00,
    market_high: 12500.00,
    position: 'below_average'
  },
  optimization_suggestions: [
    'Consider bundling thermostat recalibration with a preventive maintenance contract for 15% savings on future visits.',
    'Sourcing the compressor unit from a preferred vendor network could reduce material costs by approximately $200-$350.',
    'Scheduling during off-peak season (spring/fall) would eliminate the urgency adjustment of $645.',
    'Request bulk pricing on R-410A refrigerant if additional units in the building will need recharging within 6 months.'
  ],
  risk_flags: [
    'Urgency premium applied -- 15% surcharge due to Urgent timeline request.',
    'Compressor availability may vary; lead times of 3-5 business days should be factored into scheduling.',
    'Commercial property multiplier active -- ensure proper licensing and insurance documentation is current.'
  ],
  pricing_factors: {
    service_type: 'HVAC',
    region: 'Northeast US',
    urgency_level: 'Urgent',
    property_type: 'Commercial',
    labor_hours: 24,
    urgency_multiplier: 1.15,
    property_multiplier: 1.10
  }
}

// ---------------------------------------------------------------------------
// Helper: currency formatting
// ---------------------------------------------------------------------------

function formatCurrency(value: number | undefined | null): string {
  if (value === undefined || value === null || isNaN(value)) return '$0.00'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
}

// ---------------------------------------------------------------------------
// Helper: markdown renderer
// ---------------------------------------------------------------------------

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-950 text-gray-100">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition-colors">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ConfidenceGauge({ score }: { score: number }) {
  const safeScore = Math.min(100, Math.max(0, score ?? 0))
  const getColor = () => {
    if (safeScore >= 80) return 'text-emerald-400'
    if (safeScore >= 60) return 'text-amber-400'
    return 'text-red-400'
  }
  const getBgColor = () => {
    if (safeScore >= 80) return 'bg-emerald-500/20'
    if (safeScore >= 60) return 'bg-amber-500/20'
    return 'bg-red-500/20'
  }
  const getBarColor = () => {
    if (safeScore >= 80) return 'bg-emerald-500'
    if (safeScore >= 60) return 'bg-amber-500'
    return 'bg-red-500'
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400 uppercase tracking-wider font-medium">Confidence Score</span>
        <span className={cn('text-lg font-bold', getColor())}>{safeScore}%</span>
      </div>
      <div className={cn('h-2 rounded-full w-full', getBgColor())}>
        <div className={cn('h-full rounded-full transition-all duration-700', getBarColor())} style={{ width: `${safeScore}%` }} />
      </div>
    </div>
  )
}

function CostBreakdownBar({ label, value, total, icon }: { label: string; value: number; total: number; icon: React.ReactNode }) {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2 text-gray-300">
          {icon}
          <span>{label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-gray-400 text-xs">{percentage}%</span>
          <span className="font-medium text-gray-100 min-w-[90px] text-right">{formatCurrency(value)}</span>
        </div>
      </div>
      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full transition-all duration-700" style={{ width: `${Math.max(percentage, 2)}%` }} />
      </div>
    </div>
  )
}

function MarketPositionIndicator({ comparison }: { comparison: MarketComparison | undefined }) {
  if (!comparison) return null
  const low = comparison.market_low ?? 0
  const high = comparison.market_high ?? 0
  const avg = comparison.market_average ?? 0
  const position = comparison.position ?? 'at_average'
  const range = high - low
  const avgPercent = range > 0 ? ((avg - low) / range) * 100 : 50
  const positionColor = position === 'below_average' ? 'text-emerald-400' : position === 'at_average' ? 'text-blue-400' : 'text-amber-400'
  const positionBg = position === 'below_average' ? 'bg-emerald-500/20 border-emerald-500/30' : position === 'at_average' ? 'bg-blue-500/20 border-blue-500/30' : 'bg-amber-500/20 border-amber-500/30'
  const positionLabel = position === 'below_average' ? 'Below Average' : position === 'at_average' ? 'At Average' : 'Above Average'
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FiBarChart2 className="h-4 w-4 text-blue-400" />
          <span className="text-sm font-medium text-gray-200">Market Position</span>
        </div>
        <Badge className={cn('text-xs font-medium border', positionBg, positionColor)}>{positionLabel}</Badge>
      </div>
      <div className="relative pt-6 pb-2">
        <div className="h-3 bg-gradient-to-r from-emerald-600/40 via-blue-600/40 to-amber-600/40 rounded-full relative">
          <div className="absolute -top-5 text-[10px] text-gray-500 left-0">Low</div>
          <div className="absolute -top-5 text-[10px] text-gray-500 right-0">High</div>
          <div className="absolute -top-5 text-[10px] text-gray-400 font-medium" style={{ left: `${Math.max(5, Math.min(95, avgPercent))}%`, transform: 'translateX(-50%)' }}>Avg</div>
          <div className="absolute top-1/2 -translate-y-1/2 w-0.5 h-5 bg-gray-400/60 rounded-full" style={{ left: `${Math.max(2, Math.min(98, avgPercent))}%` }} />
        </div>
        <div className="flex justify-between mt-2 text-xs">
          <span className="text-emerald-400 font-medium">{formatCurrency(low)}</span>
          <span className="text-gray-400">{formatCurrency(avg)}</span>
          <span className="text-amber-400 font-medium">{formatCurrency(high)}</span>
        </div>
      </div>
    </div>
  )
}

function AgentStatusPanel({ isActive, agentName }: { isActive: boolean; agentName: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-gray-900/60 border border-gray-800 rounded-lg">
      <FiCpu className="h-4 w-4 text-blue-400" />
      <div className="flex-1 min-w-0">
        <div className="text-xs text-gray-400">Powered by</div>
        <div className="text-sm font-medium text-gray-200 truncate">{agentName}</div>
      </div>
      <div className="flex items-center gap-1.5">
        <div className={cn('h-2 w-2 rounded-full', isActive ? 'bg-emerald-400 animate-pulse' : 'bg-gray-600')} />
        <span className="text-xs text-gray-400">{isActive ? 'Processing' : 'Ready'}</span>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main page component
// ---------------------------------------------------------------------------

export default function Page() {
  const [formData, setFormData] = useState<FormState>({
    serviceType: '',
    region: '',
    scopeOfWork: '',
    laborHours: '',
    materials: '',
    urgencyLevel: 'Standard',
    propertyType: 'Residential',
    squareFootage: ''
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PricingRecommendation | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [showSampleData, setShowSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('input')
  const [currentTime, setCurrentTime] = useState('')

  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString())
    const interval = setInterval(() => setCurrentTime(new Date().toLocaleTimeString()), 1000)
    return () => clearInterval(interval)
  }, [])

  // Sample data toggle
  useEffect(() => {
    if (showSampleData) {
      setFormData(SAMPLE_FORM)
      setResult(SAMPLE_RESULT)
      setActiveTab('results')
      const sampleHistory: HistoryEntry[] = [
        {
          id: 'sample-1',
          timestamp: new Date(Date.now() - 3600000).toLocaleString(),
          serviceType: 'HVAC',
          region: 'Northeast US',
          result: SAMPLE_RESULT
        },
        {
          id: 'sample-2',
          timestamp: new Date(Date.now() - 7200000).toLocaleString(),
          serviceType: 'Plumbing',
          region: 'West Coast US',
          result: { ...SAMPLE_RESULT, recommended_price: 3200, confidence_score: 92, pricing_factors: { ...SAMPLE_RESULT.pricing_factors, service_type: 'Plumbing', region: 'West Coast US' } }
        },
        {
          id: 'sample-3',
          timestamp: new Date(Date.now() - 10800000).toLocaleString(),
          serviceType: 'Electrical',
          region: 'Midwest US',
          result: { ...SAMPLE_RESULT, recommended_price: 5400, confidence_score: 78, pricing_factors: { ...SAMPLE_RESULT.pricing_factors, service_type: 'Electrical', region: 'Midwest US' } }
        }
      ]
      setHistory(sampleHistory)
    } else {
      setFormData({ serviceType: '', region: '', scopeOfWork: '', laborHours: '', materials: '', urgencyLevel: 'Standard', propertyType: 'Residential', squareFootage: '' })
      setResult(null)
      setHistory([])
      setActiveTab('input')
    }
  }, [showSampleData])

  const handleSubmit = useCallback(async () => {
    if (!formData.serviceType || !formData.region || !formData.scopeOfWork || !formData.laborHours) {
      setError('Please fill in all required fields: Service Type, Region, Scope of Work, and Labor Hours.')
      return
    }

    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)

    const message = `Analyze this work order and provide pricing recommendation:
- Service Type: ${formData.serviceType}
- Region: ${formData.region}
- Scope of Work: ${formData.scopeOfWork}
- Estimated Labor Hours: ${formData.laborHours}
- Materials Required: ${formData.materials || 'Not specified'}
- Urgency Level: ${formData.urgencyLevel}
- Property Type: ${formData.propertyType}
- Square Footage: ${formData.squareFootage || 'Not specified'}`

    try {
      const agentResult: AIAgentResponse = await callAIAgent(message, AGENT_ID)

      if (agentResult.success) {
        const pricingData = agentResult?.response?.result as PricingRecommendation
        setResult(pricingData)
        setActiveTab('results')

        const entry: HistoryEntry = {
          id: `${Date.now()}`,
          timestamp: new Date().toLocaleString(),
          serviceType: formData.serviceType,
          region: formData.region,
          result: pricingData
        }
        setHistory(prev => [entry, ...prev].slice(0, 10))
      } else {
        setError(agentResult?.error ?? agentResult?.response?.message ?? 'Analysis failed. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [formData])

  const loadFromHistory = useCallback((entry: HistoryEntry) => {
    setResult(entry.result)
    setActiveTab('results')
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
  }, [])

  const resetForm = useCallback(() => {
    setFormData({ serviceType: '', region: '', scopeOfWork: '', laborHours: '', materials: '', urgencyLevel: 'Standard', propertyType: 'Residential', squareFootage: '' })
    setResult(null)
    setError(null)
    setActiveTab('input')
  }, [])

  // Derived data from result
  const breakdown = result?.price_breakdown
  const totalBeforeTax = breakdown?.subtotal_before_tax ?? 0
  const suggestions = Array.isArray(result?.optimization_suggestions) ? result.optimization_suggestions : []
  const riskFlags = Array.isArray(result?.risk_flags) ? result.risk_flags : []

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-950 text-gray-100">
        {/* ========== HEADER ========== */}
        <header className="border-b border-gray-800/80 bg-gray-950/90 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-600/20 rounded-lg border border-blue-500/30">
                  <FiZap className="h-5 w-5 text-blue-400" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-100 tracking-tight">AWOPIS</h1>
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest leading-none">Pricing Intelligence</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-gray-400 cursor-pointer">Sample Data</Label>
                  <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
                </div>
                <Separator orientation="vertical" className="h-6 bg-gray-800" />
                <div className="text-xs text-gray-500 hidden sm:block">{currentTime}</div>
              </div>
            </div>
          </div>
        </header>

        {/* ========== HERO ========== */}
        <div className="bg-gradient-to-b from-gray-900/80 to-gray-950 border-b border-gray-800/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 mb-3">
                <Badge className="bg-blue-600/20 text-blue-400 border-blue-500/30 text-xs font-medium">AI-Powered</Badge>
                <Badge variant="outline" className="text-gray-400 border-gray-700 text-xs">v2.0</Badge>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-100 mb-2">Agentic Work Order Pricing Intelligence System</h2>
              <p className="text-sm text-gray-400 leading-relaxed">Submit work order details to receive AI-driven pricing recommendations with cost breakdowns, market comparisons, optimization insights, and risk analysis.</p>
            </div>
          </div>
        </div>

        {/* ========== MAIN CONTENT ========== */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="bg-gray-900 border border-gray-800">
              <TabsTrigger value="input" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-400">
                <FiSliders className="h-3.5 w-3.5 mr-1.5" />
                Work Order Input
              </TabsTrigger>
              <TabsTrigger value="results" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-400" disabled={!result}>
                <FiBarChart2 className="h-3.5 w-3.5 mr-1.5" />
                Analysis Results
              </TabsTrigger>
              <TabsTrigger value="history" className="data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-400">
                <FiClock className="h-3.5 w-3.5 mr-1.5" />
                History ({history.length})
              </TabsTrigger>
            </TabsList>

            {/* ===================== INPUT TAB ===================== */}
            <TabsContent value="input">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Form Card */}
                <div className="lg:col-span-2">
                  <Card className="bg-gray-900/80 border-gray-800 shadow-xl">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg text-gray-100 flex items-center gap-2">
                        <FiTool className="h-5 w-5 text-blue-400" />
                        Work Order Details
                      </CardTitle>
                      <CardDescription className="text-gray-400">Fill in the details below to generate an AI-powered pricing analysis. Fields marked with * are required.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      {/* Row 1: Service Type + Region */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-gray-300 text-sm flex items-center gap-1">
                            <FiGrid className="h-3.5 w-3.5 text-gray-500" />
                            Service Type *
                          </Label>
                          <Select value={formData.serviceType} onValueChange={(val) => setFormData(prev => ({ ...prev, serviceType: val }))}>
                            <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-200 focus:ring-blue-500 focus:border-blue-500">
                              <SelectValue placeholder="Select service type" />
                            </SelectTrigger>
                            <SelectContent className="bg-gray-800 border-gray-700">
                              {SERVICE_TYPES.map(st => (
                                <SelectItem key={st} value={st} className="text-gray-200 focus:bg-gray-700">{st}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-gray-300 text-sm flex items-center gap-1">
                            <FiMapPin className="h-3.5 w-3.5 text-gray-500" />
                            Region / Location *
                          </Label>
                          <Select value={formData.region} onValueChange={(val) => setFormData(prev => ({ ...prev, region: val }))}>
                            <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-200 focus:ring-blue-500 focus:border-blue-500">
                              <SelectValue placeholder="Select region" />
                            </SelectTrigger>
                            <SelectContent className="bg-gray-800 border-gray-700">
                              {REGIONS.map(r => (
                                <SelectItem key={r} value={r} className="text-gray-200 focus:bg-gray-700">{r}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Scope of Work */}
                      <div className="space-y-2">
                        <Label className="text-gray-300 text-sm flex items-center gap-1">
                          <FiLayers className="h-3.5 w-3.5 text-gray-500" />
                          Scope of Work *
                        </Label>
                        <Textarea
                          placeholder="Describe the work to be performed in detail..."
                          value={formData.scopeOfWork}
                          onChange={(e) => setFormData(prev => ({ ...prev, scopeOfWork: e.target.value }))}
                          className="bg-gray-800 border-gray-700 text-gray-200 placeholder:text-gray-500 min-h-[100px] focus:ring-blue-500 focus:border-blue-500"
                          rows={4}
                        />
                      </div>

                      {/* Row 2: Labor Hours + Square Footage */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-gray-300 text-sm flex items-center gap-1">
                            <FiClock className="h-3.5 w-3.5 text-gray-500" />
                            Estimated Labor Hours *
                          </Label>
                          <Input
                            type="number"
                            min="1"
                            max="500"
                            placeholder="e.g., 24"
                            value={formData.laborHours}
                            onChange={(e) => setFormData(prev => ({ ...prev, laborHours: e.target.value }))}
                            className="bg-gray-800 border-gray-700 text-gray-200 placeholder:text-gray-500 focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-gray-300 text-sm flex items-center gap-1">
                            <FiMaximize2 className="h-3.5 w-3.5 text-gray-500" />
                            Square Footage
                          </Label>
                          <Input
                            type="number"
                            min="0"
                            placeholder="e.g., 15000"
                            value={formData.squareFootage}
                            onChange={(e) => setFormData(prev => ({ ...prev, squareFootage: e.target.value }))}
                            className="bg-gray-800 border-gray-700 text-gray-200 placeholder:text-gray-500 focus:ring-blue-500 focus:border-blue-500"
                          />
                        </div>
                      </div>

                      {/* Materials */}
                      <div className="space-y-2">
                        <Label className="text-gray-300 text-sm flex items-center gap-1">
                          <FiDatabase className="h-3.5 w-3.5 text-gray-500" />
                          Materials Required
                        </Label>
                        <Textarea
                          placeholder="List required materials, separated by commas..."
                          value={formData.materials}
                          onChange={(e) => setFormData(prev => ({ ...prev, materials: e.target.value }))}
                          className="bg-gray-800 border-gray-700 text-gray-200 placeholder:text-gray-500 min-h-[70px] focus:ring-blue-500 focus:border-blue-500"
                          rows={3}
                        />
                      </div>

                      {/* Row 3: Urgency + Property Type */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-gray-300 text-sm flex items-center gap-1">
                            <FiAlertTriangle className="h-3.5 w-3.5 text-gray-500" />
                            Urgency Level
                          </Label>
                          <Select value={formData.urgencyLevel} onValueChange={(val) => setFormData(prev => ({ ...prev, urgencyLevel: val }))}>
                            <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-200 focus:ring-blue-500 focus:border-blue-500">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-gray-800 border-gray-700">
                              {URGENCY_LEVELS.map(u => (
                                <SelectItem key={u} value={u} className="text-gray-200 focus:bg-gray-700">
                                  {u === 'Emergency' ? (
                                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red-500 inline-block" />{u}</span>
                                  ) : u === 'Urgent' ? (
                                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500 inline-block" />{u}</span>
                                  ) : (
                                    <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" />{u}</span>
                                  )}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-gray-300 text-sm flex items-center gap-1">
                            <FiHome className="h-3.5 w-3.5 text-gray-500" />
                            Property Type
                          </Label>
                          <Select value={formData.propertyType} onValueChange={(val) => setFormData(prev => ({ ...prev, propertyType: val }))}>
                            <SelectTrigger className="bg-gray-800 border-gray-700 text-gray-200 focus:ring-blue-500 focus:border-blue-500">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-gray-800 border-gray-700">
                              {PROPERTY_TYPES.map(pt => (
                                <SelectItem key={pt} value={pt} className="text-gray-200 focus:bg-gray-700">{pt}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {/* Error Display */}
                      {error && (
                        <div className="flex items-start gap-3 p-3 bg-red-950/40 border border-red-800/50 rounded-lg">
                          <FiAlertTriangle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
                          <p className="text-sm text-red-300">{error}</p>
                        </div>
                      )}
                    </CardContent>
                    <CardFooter className="flex items-center gap-3 pt-2">
                      <Button
                        onClick={handleSubmit}
                        disabled={loading}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 transition-all duration-200 disabled:opacity-50"
                      >
                        {loading ? (
                          <>
                            <FiLoader className="h-4 w-4 mr-2 animate-spin" />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <FiSend className="h-4 w-4 mr-2" />
                            Generate Pricing Analysis
                          </>
                        )}
                      </Button>
                      <Button variant="outline" onClick={resetForm} className="border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-gray-100">
                        <FiRefreshCw className="h-4 w-4 mr-2" />
                        Reset
                      </Button>
                    </CardFooter>
                  </Card>
                </div>

                {/* Sidebar Info */}
                <div className="space-y-4">
                  <AgentStatusPanel isActive={loading} agentName="AWOPIS Pricing Intelligence Agent" />

                  <Card className="bg-gray-900/80 border-gray-800">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm text-gray-200 flex items-center gap-2">
                        <FiInfo className="h-4 w-4 text-blue-400" />
                        How It Works
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="p-1.5 bg-blue-600/20 rounded-md mt-0.5">
                          <FiHash className="h-3 w-3 text-blue-400" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-300">Input Parameters</p>
                          <p className="text-[11px] text-gray-500">Provide work order details including service type, region, labor estimates, and materials.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="p-1.5 bg-blue-600/20 rounded-md mt-0.5">
                          <FiCpu className="h-3 w-3 text-blue-400" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-300">AI Analysis</p>
                          <p className="text-[11px] text-gray-500">The agent evaluates pricing factors, market data, and applies multipliers for urgency and property type.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="p-1.5 bg-blue-600/20 rounded-md mt-0.5">
                          <FiTarget className="h-3 w-3 text-blue-400" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-300">Recommendation</p>
                          <p className="text-[11px] text-gray-500">Receive a comprehensive pricing breakdown with market comparison, optimization tips, and risk flags.</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gray-900/80 border-gray-800">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm text-gray-200 flex items-center gap-2">
                        <FiShield className="h-4 w-4 text-emerald-400" />
                        Supported Services
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex flex-wrap gap-1.5">
                        {SERVICE_TYPES.map(st => (
                          <Badge key={st} variant="outline" className="text-[10px] text-gray-400 border-gray-700 bg-gray-800/50">{st}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            {/* ===================== RESULTS TAB ===================== */}
            <TabsContent value="results">
              {result ? (
                <div className="space-y-6">
                  {/* Top Row: Price Summary + Confidence + Market */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* Price Summary */}
                    <Card className="bg-gradient-to-br from-blue-950/60 to-gray-900 border-blue-800/40 shadow-xl shadow-blue-900/10 lg:col-span-1">
                      <CardContent className="pt-6 space-y-4">
                        <div className="flex items-center gap-2 text-sm text-blue-300">
                          <FiDollarSign className="h-4 w-4" />
                          Recommended Price
                        </div>
                        <div className="text-4xl font-bold text-gray-100 tracking-tight">
                          {formatCurrency(result?.recommended_price)}
                        </div>
                        <ConfidenceGauge score={result?.confidence_score ?? 0} />
                        <Separator className="bg-gray-800" />
                        <div className="space-y-2">
                          <p className="text-xs text-gray-500 uppercase tracking-wider font-medium">Summary</p>
                          <p className="text-sm text-gray-300 leading-relaxed">{result?.work_order_summary ?? 'No summary available.'}</p>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Market Comparison */}
                    <Card className="bg-gray-900/80 border-gray-800 lg:col-span-1">
                      <CardContent className="pt-6 space-y-4">
                        <MarketPositionIndicator comparison={result?.market_comparison} />
                        <Separator className="bg-gray-800" />
                        <div className="grid grid-cols-3 gap-2">
                          <div className="text-center p-3 bg-emerald-950/30 border border-emerald-800/30 rounded-lg">
                            <FiTrendingDown className="h-4 w-4 text-emerald-400 mx-auto mb-1" />
                            <p className="text-[10px] text-gray-500 uppercase">Low</p>
                            <p className="text-sm font-semibold text-emerald-400">{formatCurrency(result?.market_comparison?.market_low)}</p>
                          </div>
                          <div className="text-center p-3 bg-blue-950/30 border border-blue-800/30 rounded-lg">
                            <FiActivity className="h-4 w-4 text-blue-400 mx-auto mb-1" />
                            <p className="text-[10px] text-gray-500 uppercase">Average</p>
                            <p className="text-sm font-semibold text-blue-400">{formatCurrency(result?.market_comparison?.market_average)}</p>
                          </div>
                          <div className="text-center p-3 bg-amber-950/30 border border-amber-800/30 rounded-lg">
                            <FiTrendingUp className="h-4 w-4 text-amber-400 mx-auto mb-1" />
                            <p className="text-[10px] text-gray-500 uppercase">High</p>
                            <p className="text-sm font-semibold text-amber-400">{formatCurrency(result?.market_comparison?.market_high)}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Pricing Factors */}
                    <Card className="bg-gray-900/80 border-gray-800 lg:col-span-1">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm text-gray-200 flex items-center gap-2">
                          <FiSliders className="h-4 w-4 text-blue-400" />
                          Pricing Factors
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2.5 bg-gray-800/60 rounded-lg border border-gray-700/50">
                            <p className="text-[10px] text-gray-500 uppercase mb-0.5">Service</p>
                            <p className="text-sm font-medium text-gray-200">{result?.pricing_factors?.service_type ?? 'N/A'}</p>
                          </div>
                          <div className="p-2.5 bg-gray-800/60 rounded-lg border border-gray-700/50">
                            <p className="text-[10px] text-gray-500 uppercase mb-0.5">Region</p>
                            <p className="text-sm font-medium text-gray-200">{result?.pricing_factors?.region ?? 'N/A'}</p>
                          </div>
                          <div className="p-2.5 bg-gray-800/60 rounded-lg border border-gray-700/50">
                            <p className="text-[10px] text-gray-500 uppercase mb-0.5">Urgency</p>
                            <p className="text-sm font-medium text-gray-200">{result?.pricing_factors?.urgency_level ?? 'N/A'}</p>
                          </div>
                          <div className="p-2.5 bg-gray-800/60 rounded-lg border border-gray-700/50">
                            <p className="text-[10px] text-gray-500 uppercase mb-0.5">Property</p>
                            <p className="text-sm font-medium text-gray-200">{result?.pricing_factors?.property_type ?? 'N/A'}</p>
                          </div>
                          <div className="p-2.5 bg-gray-800/60 rounded-lg border border-gray-700/50">
                            <p className="text-[10px] text-gray-500 uppercase mb-0.5">Labor Hrs</p>
                            <p className="text-sm font-medium text-gray-200">{result?.pricing_factors?.labor_hours ?? 'N/A'}</p>
                          </div>
                        </div>
                        <Separator className="bg-gray-800" />
                        <div className="flex items-center gap-2">
                          <Badge className="bg-amber-600/20 text-amber-400 border-amber-500/30 text-xs">
                            <FiPercent className="h-3 w-3 mr-1" />
                            Urgency: x{result?.pricing_factors?.urgency_multiplier ?? 1}
                          </Badge>
                          <Badge className="bg-purple-600/20 text-purple-400 border-purple-500/30 text-xs">
                            <FiPercent className="h-3 w-3 mr-1" />
                            Property: x{result?.pricing_factors?.property_multiplier ?? 1}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Cost Breakdown */}
                  <Card className="bg-gray-900/80 border-gray-800">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg text-gray-100 flex items-center gap-2">
                        <FiDollarSign className="h-5 w-5 text-blue-400" />
                        Cost Breakdown
                      </CardTitle>
                      <CardDescription className="text-gray-400">Detailed breakdown of all cost components contributing to the recommended price.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4">
                        <CostBreakdownBar label="Base Labor Cost" value={breakdown?.base_labor_cost ?? 0} total={totalBeforeTax} icon={<FiClock className="h-3.5 w-3.5 text-blue-400" />} />
                        <CostBreakdownBar label="Material Cost" value={breakdown?.material_cost ?? 0} total={totalBeforeTax} icon={<FiDatabase className="h-3.5 w-3.5 text-emerald-400" />} />
                        <CostBreakdownBar label="Urgency Adjustment" value={breakdown?.urgency_adjustment ?? 0} total={totalBeforeTax} icon={<FiAlertTriangle className="h-3.5 w-3.5 text-amber-400" />} />
                        <CostBreakdownBar label="Property Type Adjustment" value={breakdown?.property_type_adjustment ?? 0} total={totalBeforeTax} icon={<FiHome className="h-3.5 w-3.5 text-purple-400" />} />
                        <CostBreakdownBar label="Overhead & Profit" value={breakdown?.overhead_and_profit ?? 0} total={totalBeforeTax} icon={<FiTrendingUp className="h-3.5 w-3.5 text-cyan-400" />} />
                      </div>
                      <Separator className="bg-gray-800" />
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-gray-400">Subtotal (Before Tax)</span>
                          <span className="text-lg font-semibold text-gray-200">{formatCurrency(breakdown?.subtotal_before_tax)}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-gray-400">Estimated Tax</span>
                          <span className="text-lg font-semibold text-gray-200">{formatCurrency(breakdown?.estimated_tax)}</span>
                        </div>
                        <div className="flex items-center gap-3 sm:border-l sm:border-gray-800 sm:pl-6">
                          <span className="text-sm font-medium text-blue-300">Total</span>
                          <span className="text-2xl font-bold text-blue-400">{formatCurrency(result?.recommended_price)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Bottom Row: Suggestions + Risk Flags */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Optimization Suggestions */}
                    <Card className="bg-gray-900/80 border-gray-800">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm text-gray-200 flex items-center gap-2">
                          <FiCheckCircle className="h-4 w-4 text-emerald-400" />
                          Optimization Suggestions
                          {suggestions.length > 0 && (
                            <Badge variant="outline" className="text-[10px] text-gray-400 border-gray-700 ml-auto">{suggestions.length}</Badge>
                          )}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {suggestions.length > 0 ? (
                          <ScrollArea className="max-h-[280px]">
                            <div className="space-y-2.5 pr-2">
                              {suggestions.map((suggestion, idx) => (
                                <div key={idx} className="flex items-start gap-3 p-3 bg-emerald-950/20 border border-emerald-800/20 rounded-lg transition-colors hover:bg-emerald-950/30">
                                  <FiCheckCircle className="h-4 w-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                  <p className="text-sm text-gray-300 leading-relaxed">{suggestion}</p>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        ) : (
                          <div className="text-center py-6 text-gray-500 text-sm">
                            <FiCheckCircle className="h-8 w-8 mx-auto mb-2 opacity-30" />
                            No optimization suggestions available.
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Risk Flags */}
                    <Card className="bg-gray-900/80 border-gray-800">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm text-gray-200 flex items-center gap-2">
                          <FiAlertTriangle className="h-4 w-4 text-amber-400" />
                          Risk Flags
                          {riskFlags.length > 0 && (
                            <Badge variant="outline" className="text-[10px] text-amber-400 border-amber-700/50 ml-auto">{riskFlags.length}</Badge>
                          )}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {riskFlags.length > 0 ? (
                          <ScrollArea className="max-h-[280px]">
                            <div className="space-y-2.5 pr-2">
                              {riskFlags.map((flag, idx) => (
                                <div key={idx} className="flex items-start gap-3 p-3 bg-red-950/20 border border-red-800/20 rounded-lg transition-colors hover:bg-red-950/30">
                                  <FiAlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 flex-shrink-0" />
                                  <p className="text-sm text-gray-300 leading-relaxed">{flag}</p>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        ) : (
                          <div className="text-center py-6 text-gray-500 text-sm">
                            <FiShield className="h-8 w-8 mx-auto mb-2 opacity-30" />
                            No risk flags identified.
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Back to Input */}
                  <div className="flex items-center gap-3">
                    <Button variant="outline" onClick={() => setActiveTab('input')} className="border-gray-700 text-gray-300 hover:bg-gray-800">
                      <FiChevronRight className="h-4 w-4 mr-2 rotate-180" />
                      Back to Input
                    </Button>
                    <Button variant="outline" onClick={() => { resetForm() }} className="border-gray-700 text-gray-300 hover:bg-gray-800">
                      <FiRefreshCw className="h-4 w-4 mr-2" />
                      New Analysis
                    </Button>
                  </div>

                  {/* Agent Info Footer */}
                  <div className="mt-4">
                    <AgentStatusPanel isActive={false} agentName="AWOPIS Pricing Intelligence Agent" />
                  </div>
                </div>
              ) : (
                <div className="text-center py-16">
                  <FiBarChart2 className="h-12 w-12 mx-auto mb-4 text-gray-700" />
                  <h3 className="text-lg font-medium text-gray-400 mb-2">No Analysis Results Yet</h3>
                  <p className="text-sm text-gray-500 mb-4">Submit a work order to generate pricing analysis.</p>
                  <Button onClick={() => setActiveTab('input')} className="bg-blue-600 hover:bg-blue-700 text-white">
                    <FiSliders className="h-4 w-4 mr-2" />
                    Go to Input Form
                  </Button>
                </div>
              )}
            </TabsContent>

            {/* ===================== HISTORY TAB ===================== */}
            <TabsContent value="history">
              <Card className="bg-gray-900/80 border-gray-800">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg text-gray-100 flex items-center gap-2">
                      <FiClock className="h-5 w-5 text-blue-400" />
                      Analysis History
                    </CardTitle>
                    {history.length > 0 && (
                      <Button variant="outline" size="sm" onClick={clearHistory} className="border-gray-700 text-gray-400 hover:bg-gray-800 hover:text-red-400 text-xs">
                        <FiTrash2 className="h-3 w-3 mr-1" />
                        Clear All
                      </Button>
                    )}
                  </div>
                  <CardDescription className="text-gray-400">Review past pricing analyses. Click any entry to view its full results.</CardDescription>
                </CardHeader>
                <CardContent>
                  {history.length > 0 ? (
                    <ScrollArea className="max-h-[500px]">
                      <div className="space-y-2 pr-2">
                        {history.map((entry) => {
                          const entryConfidence = entry?.result?.confidence_score ?? 0
                          const confColor = entryConfidence >= 80 ? 'text-emerald-400' : entryConfidence >= 60 ? 'text-amber-400' : 'text-red-400'
                          return (
                            <div
                              key={entry.id}
                              onClick={() => loadFromHistory(entry)}
                              className="flex items-center gap-4 p-4 bg-gray-800/50 border border-gray-700/50 rounded-lg cursor-pointer transition-all duration-200 hover:bg-gray-800 hover:border-gray-600"
                            >
                              <div className="p-2 bg-blue-600/20 rounded-lg flex-shrink-0">
                                <FiTool className="h-4 w-4 text-blue-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-0.5">
                                  <span className="text-sm font-medium text-gray-200">{entry.serviceType}</span>
                                  <Badge variant="outline" className="text-[10px] text-gray-400 border-gray-700">{entry.region}</Badge>
                                </div>
                                <p className="text-xs text-gray-500">{entry.timestamp}</p>
                              </div>
                              <div className="text-right flex-shrink-0">
                                <p className="text-sm font-semibold text-gray-100">{formatCurrency(entry?.result?.recommended_price)}</p>
                                <p className={cn('text-xs font-medium', confColor)}>{entryConfidence}% conf.</p>
                              </div>
                              <FiChevronRight className="h-4 w-4 text-gray-600 flex-shrink-0" />
                            </div>
                          )
                        })}
                      </div>
                    </ScrollArea>
                  ) : (
                    <div className="text-center py-12">
                      <FiClock className="h-10 w-10 mx-auto mb-3 text-gray-700" />
                      <h3 className="text-sm font-medium text-gray-400 mb-1">No History Yet</h3>
                      <p className="text-xs text-gray-500">Completed analyses will appear here for quick review.</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Agent Info Footer */}
              <div className="mt-4">
                <AgentStatusPanel isActive={false} agentName="AWOPIS Pricing Intelligence Agent" />
              </div>
            </TabsContent>
          </Tabs>
        </main>

        {/* ========== FOOTER ========== */}
        <footer className="border-t border-gray-800/50 mt-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <FiZap className="h-3 w-3 text-blue-400" />
                <span>AWOPIS -- Agentic Work Order Pricing Intelligence System</span>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-600">
                <span>Agent ID: {AGENT_ID.slice(0, 8)}...</span>
                <span>Model: GPT-4.1</span>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  )
}
