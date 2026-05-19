import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UsePipes,
} from '@nestjs/common'
import {
  MonthlyFinancialUpsertInput,
  MonthlyFinancialListQuery,
} from '@phase1/types'
import { ZodValidationPipe } from '../common/zod-pipe'
import { MonthlyFinancialsService } from './monthly-financials.service'

@Controller('monthly-financials')
export class MonthlyFinancialsController {
  constructor(private readonly svc: MonthlyFinancialsService) {}

  @Get()
  list(@Query(new ZodValidationPipe(MonthlyFinancialListQuery)) q: MonthlyFinancialListQuery) {
    return this.svc.list(q)
  }

  @Get('property/:propertyId/year/:year')
  yearSummary(
    @Param('propertyId') propertyId: string,
    @Param('year', ParseIntPipe) year: number,
  ) {
    return this.svc.propertyYearSummary(propertyId, year)
  }

  @Post()
  @UsePipes(new ZodValidationPipe(MonthlyFinancialUpsertInput))
  upsert(@Body() body: MonthlyFinancialUpsertInput) {
    return this.svc.upsert(body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id)
  }
}
