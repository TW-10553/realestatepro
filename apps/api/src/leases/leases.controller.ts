import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UsePipes,
} from '@nestjs/common'
import {
  LeaseCreateInput,
  LeaseUpdateInput,
  LeaseListQuery,
} from '@phase1/types'
import { ZodValidationPipe } from '../common/zod-pipe'
import { LeasesService } from './leases.service'

@Controller('leases')
export class LeasesController {
  constructor(private readonly svc: LeasesService) {}

  @Get()
  list(@Query(new ZodValidationPipe(LeaseListQuery)) q: LeaseListQuery) {
    return this.svc.list(q)
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.svc.get(id)
  }

  @Post()
  @UsePipes(new ZodValidationPipe(LeaseCreateInput))
  create(@Body() body: LeaseCreateInput) {
    return this.svc.create(body)
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(LeaseUpdateInput))
  update(@Param('id') id: string, @Body() body: LeaseUpdateInput) {
    return this.svc.update(id, body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id)
  }
}
