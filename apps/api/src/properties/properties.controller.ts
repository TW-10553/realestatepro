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
  @UsePipes(new ZodValidationPipe(PropertyCreateInput))
  create(@Body() body: PropertyCreateInput) {
    return this.svc.create(body)
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(PropertyUpdateInput))
  update(@Param('id') id: string, @Body() body: PropertyUpdateInput) {
    return this.svc.update(id, body)
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.svc.remove(id)
  }
}
