import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface ConfirmBookingRequest {
  seatIds: string[];
  sessionId: string;
  userEmail: string;
  userPhone: string;
  showId: string;
  amountPaid: number;
  userId?: string;
}

function generateBookingCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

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

    const { seatIds, sessionId, userEmail, userPhone, showId, amountPaid, userId }: ConfirmBookingRequest = await req.json();

    if (!seatIds || seatIds.length === 0 || !sessionId || !userEmail || !userPhone || !showId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { data: verifySeats, error: verifyError } = await supabase
      .from('seats')
      .select('id, status, locked_by, lock_expires_at')
      .in('id', seatIds);

    if (verifyError) {
      return new Response(
        JSON.stringify({ error: 'Failed to verify seats' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const invalidSeats = verifySeats?.filter(
      seat => seat.status !== 'locked' ||
              seat.locked_by !== sessionId ||
              new Date(seat.lock_expires_at) < new Date()
    );

    if (invalidSeats && invalidSeats.length > 0) {
      return new Response(
        JSON.stringify({ error: 'Some seats are no longer locked for this session' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { error: updateError } = await supabase
      .from('seats')
      .update({
        status: 'booked',
        locked_by: null,
        locked_at: null,
        lock_expires_at: null,
      })
      .in('id', seatIds)
      .eq('locked_by', sessionId);

    if (updateError) {
      return new Response(
        JSON.stringify({ error: 'Failed to confirm seats' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const bookings = [];
    for (const seatId of seatIds) {
      const bookingCode = generateBookingCode();
      const { data: booking, error: bookingError } = await supabase
        .from('bookings')
        .insert({
          show_id: showId,
          seat_id: seatId,
          user_email: userEmail,
          user_phone: userPhone,
          user_id: userId ?? null,
          booking_code: bookingCode,
          payment_status: 'completed',
          amount_paid: amountPaid / seatIds.length,
        })
        .select()
        .single();

      if (!bookingError && booking) {
        bookings.push(booking);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        bookings,
        message: 'Booking confirmed successfully',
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
