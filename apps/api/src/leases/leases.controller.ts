import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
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
  create(@Body(new ZodValidationPipe(LeaseCreateInput)) body: LeaseCreateInput) {
    return this.svc.create(body)
  }

  // Scope the Zod pipe to @Body only — `@UsePipes` would also run it
  // against the @Param('id') string and fail with "Expected object".
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(LeaseUpdateInput)) body: LeaseUpdateInput,
  ) {
    return this.svc.update(id, body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id)
  }
}
