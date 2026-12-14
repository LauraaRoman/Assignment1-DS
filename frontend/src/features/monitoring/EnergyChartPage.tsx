import { CalendarMonth, FlashOn, RefreshOutlined, BoltOutlined, DevicesOther } from '@mui/icons-material'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import axios from 'axios'
import { jwtDecode } from 'jwt-decode'
import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import api from '../../shared/api/client'
import type { DeviceDTO } from '../devices/types'
import ErrorMessage from '../../shared/ui/ErrorMessage'
import type { ChartDataPoint, HourlyConsumptionDTO } from './types'

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function buildChartData(records: HourlyConsumptionDTO[]): ChartDataPoint[] {
  const byHour: Record<number, number> = {}
  for (const r of records) {
    byHour[r.hour] = (byHour[r.hour] ?? 0) + r.totalKwh
  }
  return Array.from({ length: 24 }, (_, h) => ({
    hour: `${String(h).padStart(2, '0')}:00`,
    totalKwh: Math.round((byHour[h] ?? 0) * 1000) / 1000,
  }))
}

const simulatorApi = axios.create({ baseURL: '' })

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color?: string }) {
  return (
    <Card>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ bgcolor: color ?? 'primary.main', borderRadius: 2, p: 1, display: 'flex', color: 'white' }}>
            {icon}
          </Box>
          <Box>
            <Typography variant="h3" sx={{ lineHeight: 1.2 }}>{value}</Typography>
            <Typography variant="caption" color="text.secondary">{label}</Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  )
}

export default function EnergyChartPage() {
  const [date, setDate]           = useState<string>(today())
  const [data, setData]           = useState<ChartDataPoint[]>([])
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [userId, setUserId]       = useState<string | null>(null)
  const [devices, setDevices]     = useState<DeviceDTO[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('all')
  const [backfilling, setBackfilling] = useState(false)
  const [backfillMsg, setBackfillMsg] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) return
    try {
      const decoded: any = jwtDecode(token)
      api.get(`/users/by-username/${decoded.sub}`).then(res => {
        const uid = res.data.id
        setUserId(uid)
        api.get<DeviceDTO[]>(`/devices/user/${uid}`).then(r => setDevices(r.data))
      })
    } catch {
      setError('Could not resolve user.')
    }
  }, [])

  useEffect(() => {
    if (!userId || !date) return
    setLoading(true)
    setError(null)

    const req = selectedDeviceId === 'all'
      ? api.get<HourlyConsumptionDTO[]>(`/monitoring/user/${userId}`, { params: { date } })
      : api.get<HourlyConsumptionDTO[]>(`/monitoring/device/${selectedDeviceId}`, { params: { date } })

    req
      .then(res => setData(buildChartData(res.data)))
      .catch(() => setError('Could not load energy data.'))
      .finally(() => setLoading(false))
  }, [userId, date, selectedDeviceId, refreshTick])

  async function handleBackfill() {
    setBackfilling(true)
    setBackfillMsg(null)
    try {
      const params: Record<string, string> = { date }
      if (selectedDeviceId !== 'all') params.deviceId = selectedDeviceId
      const res = await simulatorApi.post('/simulate/backfill', null, { params })
      setBackfillMsg(`Sent ${res.data.total} readings. Chart will refresh shortly…`)
      setTimeout(() => {
        setRefreshTick(t => t + 1)
        setBackfillMsg(null)
      }, 1500)
    } catch {
      setBackfillMsg('Backfill failed — is the simulator running?')
    } finally {
      setBackfilling(false)
    }
  }

  const totalDay = data.reduce((s, d) => s + d.totalKwh, 0)
  const peakHour = data.reduce((p, c) => c.totalKwh > (p?.totalKwh ?? -1) ? c : p, data[0])
  const selectedDevice = devices.find(d => d.id === selectedDeviceId)
  const limitLine = selectedDevice?.maxHourlyEnergyConsumption

  return (
    <Box>
      <Stack sx={{ flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, mb: 3, gap: 2 }}>
        <Box>
          <Typography variant="h2">Energy Consumption</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Hourly breakdown for {date}
          </Typography>
        </Box>
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 0.5 }}>
            <CalendarMonth sx={{ fontSize: 18, color: 'text.secondary' }} />
            <TextField
              type="date"
              size="small"
              value={date}
              onChange={e => setDate(e.target.value)}
              slotProps={{ htmlInput: { max: today() } }}
              sx={{ width: 155 }}
            />
          </Stack>
          <Tooltip title="Fill 24h of simulated demo data for the selected date">
            <span>
              <Button
                variant="outlined"
                size="small"
                startIcon={<FlashOn />}
                onClick={handleBackfill}
                disabled={backfilling}
                color="warning"
              >
                {backfilling ? 'Sending…' : 'Demo data'}
              </Button>
            </span>
          </Tooltip>
          <Button
            variant="outlined"
            size="small"
            startIcon={<RefreshOutlined />}
            onClick={() => setRefreshTick(t => t + 1)}
            disabled={loading}
          >
            Refresh
          </Button>
        </Stack>
      </Stack>

      {/* Device filter */}
      {devices.length > 1 && (
        <Stack sx={{ flexDirection: 'row', alignItems: 'center', gap: 1.5, mb: 3 }}>
          <DevicesOther sx={{ fontSize: 18, color: 'text.secondary' }} />
          <Typography variant="body2" color="text.secondary">Device:</Typography>
          <Select
            size="small"
            value={selectedDeviceId}
            onChange={e => setSelectedDeviceId(e.target.value)}
            sx={{ minWidth: 240 }}
          >
            <MenuItem value="all">All devices (combined)</MenuItem>
            {devices.map(d => (
              <MenuItem key={d.id} value={d.id}>
                {d.description} — max {d.maxHourlyEnergyConsumption} kWh/h
              </MenuItem>
            ))}
          </Select>
        </Stack>
      )}

      {/* Stats */}
      {!loading && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard
              icon={<BoltOutlined fontSize="small" />}
              label={`Total on ${date}`}
              value={`${totalDay.toFixed(3)} kWh`}
              color="primary.main"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard
              icon={<BoltOutlined fontSize="small" />}
              label="Peak hour"
              value={peakHour ? `${peakHour.hour} · ${peakHour.totalKwh.toFixed(3)} kWh` : '—'}
              color="secondary.main"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard
              icon={<BoltOutlined fontSize="small" />}
              label="Avg per hour"
              value={`${(totalDay / 24).toFixed(3)} kWh`}
              color="info.main"
            />
          </Grid>
        </Grid>
      )}

      {backfillMsg && <Alert severity="warning" sx={{ mb: 2 }}>{backfillMsg}</Alert>}
      {error && <ErrorMessage>{error}</ErrorMessage>}

      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Stack sx={{ flexDirection: 'row', alignItems: 'center', mb: 2, gap: 1 }}>
              {selectedDevice && (
                <Chip label={selectedDevice.description} size="small" color="primary" variant="outlined" />
              )}
              {limitLine && (
                <Chip label={`Limit: ${limitLine} kWh/h`} size="small" color="error" variant="outlined" />
              )}
            </Stack>
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={data} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  interval={1}
                  angle={-45}
                  textAnchor="end"
                  height={50}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  unit=" kWh"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  width={76}
                  axisLine={false}
                  tickLine={false}
                />
                <ChartTooltip
                  formatter={(v: number) => [`${v.toFixed(3)} kWh`, 'Consumption']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                  cursor={{ fill: 'rgba(0,0,0,0.04)' }}
                />
                {limitLine && (
                  <ReferenceLine
                    y={limitLine}
                    stroke="#dc2626"
                    strokeDasharray="5 3"
                    label={{ value: `Limit ${limitLine}`, position: 'insideTopRight', fontSize: 11, fill: '#dc2626' }}
                  />
                )}
                <Bar dataKey="totalKwh" radius={[4, 4, 0, 0]} name="kWh">
                  {data.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={limitLine && entry.totalKwh > limitLine ? '#dc2626' : '#127a58'}
                      fillOpacity={entry.totalKwh === 0 ? 0.25 : 0.9}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
      </Paper>
    </Box>
  )
}
