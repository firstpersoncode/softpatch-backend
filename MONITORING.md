# Database Query Monitoring & Memory Tracking

This project now includes comprehensive database query monitoring and memory tracking capabilities to help identify performance bottlenecks and memory-intensive operations.

## Features Added

### 1. Database Query Logger (`src/utils/database-logger.ts`)

Automatically tracks and logs:
- **Slow queries**: Queries taking longer than 1s (dev) or 2s (prod)
- **Heavy queries**: Queries consuming significant memory (>50 MB)
- **Failed queries**: All database errors with full context
- **Memory usage**: Heap memory consumption per query

**Thresholds:**
- Slow query warning: 1 second
- Critical slow query: 2 seconds
- Memory warning: 50 MB
- Critical memory spike: 100 MB

### 2. Memory Tracking Utilities (`src/utils/helper.ts`)

New helper functions for tracking memory usage:

#### Basic Memory Logging
```typescript
import { logMemoryUsage } from 'src/utils/helper';

// Log current memory usage
logMemoryUsage('Before Query');
await repository.find(...);
logMemoryUsage('After Query');
```

#### Track Memory for Operations
```typescript
import { trackMemory } from 'src/utils/helper';

// Wrap any async operation to track memory
const candidates = await trackMemory(
  async () => {
    return this.openingCandidateRepository.find({
      where: { pipelineId },
      relations: { talent: true, notes: true },
    });
  },
  'getOpeningPipelineCandidates',
  50 // warn if > 50 MB consumed
);
```

#### Method Decorator
```typescript
import { TrackMemory } from 'src/utils/helper';

class MyService {
  @TrackMemory('getOpeningPipelineCandidates', 50)
  async getOpeningPipelineCandidates(pipelineId: number) {
    // This method will automatically track memory usage
    return this.repository.find(...);
  }
}
```

## Configuration

### Environment Variables

Optional environment variables for fine-tuning:

```bash
# Enable stack traces for slow/heavy queries (useful for debugging)
DB_LOG_STACK_TRACE=true

# Environment (affects logging verbosity)
BUILD_ENV=development  # or staging, production
```

### TypeORM Configuration

Updated `orm.config.ts` to:
- Enable custom `DatabaseQueryLogger`
- Set `maxQueryExecutionTime` to automatically detect slow queries
- Enable query logging in all environments

## What Gets Logged

### Development Environment
- All queries (cyan colored)
- Query parameters (truncated to 200 chars)
- Query metrics for operations >500ms
- Memory deltas for all tracked operations

### Production Environment
- Only slow queries (>2s)
- Only heavy queries (>50 MB memory)
- Query errors
- Critical memory spikes (>100 MB)

### Log Colors
- 🔵 Blue (`\x1b[36m`): Info/Debug queries
- 🟡 Yellow (`\x1b[33m`): Warnings (slow queries, high memory)
- 🔴 Red (`\x1b[31m`): Errors (critical slow queries, failures, memory spikes)

## Example Log Output

### Slow Query Warning
```
[SLOW QUERY - 1523ms] SELECT "candidate"."id", "candidate"."status"...
[Memory Usage] 247.83 MB
[Parameters] [123]
```

### Critical Memory Spike
```
[HIGH MEMORY QUERY] Query consumed 78.45 MB
[Query] SELECT * FROM opening_candidates WHERE...
[CRITICAL MEMORY SPIKE] Query consumed 78.45 MB!
[Full Query] <full query here>
<stack trace>
```

### Memory Tracking
```
[Memory Tracking - getOpeningPipelineCandidates]
{
  duration: '1234ms',
  heapUsed: '+52.34 MB',
  heapTotal: '+64.12 MB',
  rss: '+58.90 MB'
}
```

## Usage Examples

### Example 1: Track Heavy Service Method
```typescript
import { Injectable } from '@nestjs/common';
import { trackMemory } from 'src/utils/helper';

@Injectable()
export class RecruiterOpeningPipelineService {
  async getOpeningPipelineCandidates(pipelineId: number) {
    // Wrap the entire operation
    return trackMemory(
      async () => {
        const query = this.openingCandidateRepository
          .createQueryBuilder('candidate')
          .leftJoinAndSelect('candidate.talent', 'talent')
          // ... many more joins
          .where('candidate.pipelineId = :pipelineId', { pipelineId });
        
        return query.getMany();
      },
      'getOpeningPipelineCandidates',
      50 // Warn if > 50MB
    );
  }
}
```

### Example 2: Track Multiple Operations
```typescript
async someComplexOperation() {
  logMemoryUsage('Start');

  const openings = await trackMemory(
    () => this.openingRepository.find({ relations: {...} }),
    'loadOpenings',
    30
  );
  
  const talents = await trackMemory(
    () => this.talentRepository.find({ relations: {...} }),
    'loadTalents',
    30
  );
  
  logMemoryUsage('After Loading Data');
  
  // Process data...
  
  logMemoryUsage('End');
}
```

### Example 3: Use Decorator (Recommended for Services)
```typescript
import { TrackMemory } from 'src/utils/helper';

@Injectable()
export class MyService {
  @TrackMemory('loadAllUsers', 100)
  async loadAllUsers() {
    return this.userRepository.find({
      relations: { talent: { profile: true, skills: true } }
    });
  }
}
```

## Monitoring in Production

1. **Check logs for slow queries:**
   ```bash
   # Filter for slow queries
   grep "SLOW QUERY" /var/log/app.log
   
   # Filter for critical queries
   grep "CRITICAL" /var/log/app.log
   ```

2. **Monitor memory spikes:**
   ```bash
   # Check memory-intensive queries
   grep "HIGH MEMORY QUERY" /var/log/app.log
   ```

3. **Identify patterns:**
   - Look for repeated slow queries (candidates for optimization)
   - Track which endpoints/operations cause spikes
   - Correlate with user complaints about slow responses

## Next Steps / Recommendations

Based on the analysis, consider adding memory tracking to:

1. **Priority 1 (High Risk):**
   - `RecruiterOpeningPipelineService.getOpeningPipelineCandidates()`
   - `RecruiterOpeningPipelineService.getPipelineSchedules()`
   
2. **Priority 2 (Medium Risk):**
   - `RecruiterTalentGroupService.getTalentGroups()`
   - `RecruiterAssessmentService.getAssessments()`

3. **Add pagination** to unbounded queries (see analysis in previous conversation)

## Testing

After rebuilding, start the app and watch for logs:

```bash
npm run build
npm run start:dev
```

You should see query logs with timing and memory info in the console.




--- TODO ---

## **🔴 CRITICAL (Items 1-3) - Do These First**
These eliminate **50-80% of duplicate queries** visible in your logs:

1. ✅ **Create request-scoped cache service** - Foundation for caching
2. ✅ **Token/session caching in auth** - Eliminates 10-20 duplicate queries per request
3. ✅ **Cache recruiter entity** - Eliminates 5-10 queries per request

## **🟠 HIGH (Items 4-6) - High Impact**
Fix N+1 patterns and add pagination:

4. ✅ **Fix N+1 in getOpeningPipelineCandidates** - Query groups in bulk
5. ~~**Pagination for getPipelineSchedules**~~ - Date range filtering is sufficient (natural pagination)
6. ✅ **Reduce data loaded in getOpeningPipelineCandidates** - Load only latest note/schedule per candidate (was: Pagination)

## **🟡 MEDIUM (Items 7-10) - Optimizations**
Further reduce query overhead:

7. ~~**Optimize recruiter loading**~~ - Skipped (broke frontend - profile data needed)
8. ✅ **App-level cache for frameworks** - 5-minute TTL, shared across all requests
9. ✅ **Cache FrameworkController.getFrameworks** - Uses app-level service cache
10. **Reduce unnecessary joins** - Audit and remove unused relations

## **🟢 LOW (Items 11-12) - Future Improvements**

11. ✅ **Add database indexes** - Complete! Migration `1768665759071-indexes.ts` applied
   - ✅ Talent relation indexes: `talent_skills`, `talent_experiences`, `talent_projects`, `talent_resumes` (talentId)
   - ✅ Pipeline indexes: `opening_candidates` (pipelineId)
   - ✅ Schedule indexes: `opening_candidate_schedules` (candidateId, dates, status, created_at)
   - ✅ Note/log indexes: `opening_candidate_notes` (candidateId, composite type+created_at)
12. **Consider Redis** - Only when scaling to multiple instances

**Start with items 1-3** and you'll see immediate improvement in your logs!