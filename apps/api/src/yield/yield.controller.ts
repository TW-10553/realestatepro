import { Controller, Get, Param, Query } from '@nestjs/common'
import { YieldService } from './yield.service'

@Controller('yield')
export class YieldController {
  constructor(private readonly svc: YieldService) {}

  @Get('portfolio')
  portfolio(@Query('year') year?: string) {
    return this.svc.portfolio(year ? Number(year) : undefined)
  }

  @Get('dashboard')
  dashboard(@Query('year') year?: string) {
    return this.svc.dashboard(year ? Number(year) : undefined)
  }

  @Get('property/:id')
  forProperty(
    @Param('id') id: string,
    @Query('year') year?: string,
  ) {
    return this.svc.forProperty(id, year ? Number(year) : undefined)
  }
}
