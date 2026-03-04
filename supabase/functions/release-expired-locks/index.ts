import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date().toISOString();

    const { data: expiredSeats, error: selectError } = await supabase
      .from('seats')
      .select('id, seat_number, show_id')
      .eq('status', 'locked')
      .lt('lock_expires_at', now);

    if (selectError) {
      console.error('Error fetching expired seats:', selectError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch expired seats' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!expiredSeats || expiredSeats.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No expired locks found',
          releasedCount: 0,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { error: updateError } = await supabase
      .from('seats')
      .update({
        status: 'available',
        locked_by: null,
        locked_at: null,
        lock_expires_at: null,
      })
      .eq('status', 'locked')
      .lt('lock_expires_at', now);

    if (updateError) {
      console.error('Error releasing expired locks:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to release expired locks' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Released ${expiredSeats.length} expired seat locks`,
        releasedCount: expiredSeats.length,
        releasedSeats: expiredSeats,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
