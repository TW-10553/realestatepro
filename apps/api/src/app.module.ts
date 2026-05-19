import { Module } from '@nestjs/common'
import { PrismaModule } from './prisma/prisma.module'
import { PropertiesModule } from './properties/properties.module'
import { LeasesModule } from './leases/leases.module'
import { MonthlyFinancialsModule } from './monthly-financials/monthly-financials.module'
import { YieldModule } from './yield/yield.module'
import { HealthController } from './health.controller'

@Module({
  imports: [
    PrismaModule,
    PropertiesModule,
    LeasesModule,
    MonthlyFinancialsModule,
    YieldModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
