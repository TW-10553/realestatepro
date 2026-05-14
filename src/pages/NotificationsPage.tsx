import { useNavigate } from 'react-router-dom'
import { Bell, AlertCircle, Clock, CheckCircle2, MailOpen } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useNotificationStore } from '@/store/notificationStore'
import { usePropertyStore } from '@/store/propertyStore'
import { fmtDate } from '@/utils/formatters'
import { NotificationPriority, NotificationType } from '@/types'
import { cn } from '@/utils/cn'

const PRIORITY_CONFIG: Record<NotificationPriority, { label: string; variant: 'destructive' | 'warning' | 'secondary' }> = {
  high:   { label: '緊急', variant: 'destructive' },
  medium: { label: '重要', variant: 'warning' },
  low:    { label: '通常', variant: 'secondary' },
}

const TYPE_ICON: Record<NotificationType, React.ElementType> = {
  lease_expiry:     Clock,
  rent_arrears:     AlertCircle,
  repair_due:       AlertCircle,
  inspection_due:   CheckCircle2,
  loan_payment:     AlertCircle,
  insurance_renewal: Bell,
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const { notifications, markRead, markAllRead } = useNotificationStore()
  const { properties } = usePropertyStore()

  const propertyMap = Object.fromEntries(properties.map(p => [p.id, p]))
  const unreadCount = notifications.filter(n => !n.read).length

  const sorted = [...notifications].sort((a, b) => {
    const pOrder = { high: 0, medium: 1, low: 2 }
    if (!a.read && b.read) return -1
    if (a.read && !b.read) return 1
    return pOrder[a.priority] - pOrder[b.priority]
  })

  return (
    <div className="space-y-4 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-gray-700" />
          <span className="text-sm font-semibold text-gray-800">通知一覧</span>
          {unreadCount > 0 && (
            <Badge variant="destructive" className="text-[10px]">{unreadCount}件未読</Badge>
          )}
        </div>
        {unreadCount > 0 && (
          <Button size="sm" variant="outline" onClick={markAllRead} className="gap-1.5 text-xs">
            <MailOpen size={12} /> すべて既読にする
          </Button>
        )}
      </div>

      {/* Notifications */}
      {sorted.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border-2 border-dashed border-gray-200 bg-white">
          <p className="text-sm text-gray-400">通知はありません</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map(n => {
            const cfg = PRIORITY_CONFIG[n.priority]
            const IconComp = TYPE_ICON[n.type]
            const prop = propertyMap[n.propertyId]
            return (
              <Card key={n.id}
                className={cn('cursor-pointer transition-all hover:shadow-sm', !n.read && 'border-blue-200 bg-blue-50/30')}
                onClick={() => {
                  markRead(n.id)
                  if (n.actionUrl) navigate(n.actionUrl)
                }}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={cn('mt-0.5 shrink-0', n.priority === 'high' ? 'text-red-500' : n.priority === 'medium' ? 'text-amber-500' : 'text-gray-400')}>
                      <IconComp size={16} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={cn('text-sm font-semibold', !n.read ? 'text-gray-900' : 'text-gray-600')}>{n.title}</p>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant={cfg.variant} className="text-[9px]">{cfg.label}</Badge>
                          {!n.read && <div className="w-2 h-2 bg-blue-500 rounded-full" />}
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 mt-1 leading-relaxed">{n.message}</p>
                      <div className="flex items-center gap-3 mt-2 text-[10px] text-gray-400">
                        {prop && <span>物件: {prop.name}</span>}
                        <span>期限: {fmtDate(n.dueDate)}</span>
                        <span>{new Date(n.createdAt).toLocaleDateString('ja-JP')}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
