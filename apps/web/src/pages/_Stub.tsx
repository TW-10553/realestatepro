import { Card, CardContent } from '@/components/ui/card'

export function Stub({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-gray-900">{title}</h1>
      </div>
      <Card>
        <CardContent className="p-10 text-center">
          <p className="text-sm text-gray-500">{description}</p>
          <p className="text-[11px] text-gray-400 mt-2">(現在は未実装)</p>
        </CardContent>
      </Card>
    </div>
  )
}
