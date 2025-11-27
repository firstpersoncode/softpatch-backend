import { Controller, Get, Param, Query } from '@nestjs/common';
import { OpeningEntity } from 'src/entities/opening/opening.entity';
import { OpeningFiltersDto, OpeningService } from './opening.service';

@Controller('api/opening')
export class OpeningController {
  constructor(private readonly openingService: OpeningService) {}

  @Get()
  async getOpenings(
    @Query() filters: OpeningFiltersDto,
  ): Promise<OpeningEntity[]> {
    return this.openingService.getOpenings(filters);
  }

  @Get('count')
  async countOpenings(@Query() filters: OpeningFiltersDto): Promise<number> {
    return this.openingService.countOpenings(filters);
  }

  @Get(':slug')
  async getOpeningBySlug(@Param('slug') slug: string): Promise<OpeningEntity> {
    return this.openingService.getOpeningBySlug(slug);
  }
}
