import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SegatSquad } from '../../database/entities/segat-squad.entity';
import { SquadsService } from './squads.service';
import { SquadsController } from './squads.controller';

@Module({
  imports: [TypeOrmModule.forFeature([SegatSquad])],
  controllers: [SquadsController],
  providers: [SquadsService],
  exports: [SquadsService],
})
export class SquadsModule {}
