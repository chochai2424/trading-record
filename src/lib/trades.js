import { supabase } from './supabase'

// All Supabase access for trades lives here (the "repository" layer).
// Row-Level Security guarantees each query only ever touches the user's own rows.

/** List the signed-in user's trades, newest first. */
export async function listTrades() {
  const { data, error } = await supabase
    .from('trades')
    .select('*')
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

/** Insert a trade for the given user. Returns the saved row. */
export async function addTrade(row, userId) {
  const { data, error } = await supabase
    .from('trades')
    .insert({ ...row, user_id: userId })
    .select()
    .single()
  if (error) throw error
  return data
}

/** Update a trade by id. RLS also scopes this to the owner. Returns the row. */
export async function updateTrade(id, row) {
  const { data, error } = await supabase
    .from('trades')
    .update(row)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

/** Delete a trade by id. */
export async function deleteTrade(id) {
  const { error } = await supabase.from('trades').delete().eq('id', id)
  if (error) throw error
}
