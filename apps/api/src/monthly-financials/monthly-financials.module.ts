import { Module } from '@nestjs/common'
import { MonthlyFinancialsController } from './monthly-financials.controller'
import { MonthlyFinancialsService } from './monthly-financials.service'

@Module({
  controllers: [MonthlyFinancialsController],
  providers: [MonthlyFinancialsService],
  exports: [MonthlyFinancialsService],
})
export class MonthlyFinancialsModule {}
