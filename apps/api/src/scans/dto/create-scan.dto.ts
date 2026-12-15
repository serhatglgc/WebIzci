import { SCAN_LIMITS } from '@webizci/shared';
import { IsInt, IsOptional, IsUrl, Max, Min } from 'class-validator';

export class CreateScanDto {
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true, require_tld: false },
    { message: 'Geçerli bir http(s) adresi girin (örn. https://ornek.com)' },
  )
  url: string;

  @IsOptional()
  @IsInt()
  @Min(SCAN_LIMITS.maxPages.min)
  @Max(SCAN_LIMITS.maxPages.max)
  maxPages?: number;

  @IsOptional()
  @IsInt()
  @Min(SCAN_LIMITS.maxDepth.min)
  @Max(SCAN_LIMITS.maxDepth.max)
  maxDepth?: number;
}
