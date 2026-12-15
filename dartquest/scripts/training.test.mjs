import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('training session table has owner RLS',()=>{const sql=readFileSync(new URL('../supabase/migrations/20260907062651_training_sessions.sql',import.meta.url),'utf8');assert.match(sql,/enable row level security/);assert.match(sql,/auth\.uid\(\)\) = user_id/);assert.match(sql,/training_sessions_user_created_idx/)})
test('local and online training share the custom exercise list only',()=>{
 for(const file of ['Training','OnlineTraining','CustomTraining']){
  const source=readFileSync(new URL('../src/features/training/'+file+'.jsx',import.meta.url),'utf8')
  assert.match(source,/CUSTOM_GAMES/)
  assert.doesNotMatch(source,/trainingTemplates|bull.finisher|random.checkouts?|201 Training|StandardTraining/i)
 }
})
