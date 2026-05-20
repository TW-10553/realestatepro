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
  PropertyCreateInput,
  PropertyUpdateInput,
  PropertyListQuery,
} from '@phase1/types'
import { ZodValidationPipe } from '../common/zod-pipe'
import { PropertiesService } from './properties.service'

@Controller('properties')
export class PropertiesController {
  constructor(private readonly svc: PropertiesService) {}

  @Get()
  list(@Query(new ZodValidationPipe(PropertyListQuery)) q: PropertyListQuery) {
    return this.svc.list(q)
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.svc.get(id)
  }

  @Post()
  create(@Body(new ZodValidationPipe(PropertyCreateInput)) body: PropertyCreateInput) {
    return this.svc.create(body)
  }

  // Scope the Zod pipe to the @Body only — otherwise the @UsePipes
  // decorator runs it against the @Param('id') string too, which fails
  // with "Expected object, received string" on every PATCH request.
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(PropertyUpdateInput)) body: PropertyUpdateInput,
  ) {
    return this.svc.update(id, body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id)
  }
}
