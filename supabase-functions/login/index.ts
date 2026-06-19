// Edge Function: login – unchanged logic, keep as-is on Supabase
// Only ensure CORS headers remain for GitHub Pages / static hosting

Deno.serve(async (req) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Content-Type': 'application/json'
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers })
  }

  try {
    const { username, password, deviceId } = await req.json()

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    const userResponse = await fetch(
      `${supabaseUrl}/rest/v1/users?username=eq.${username}&password=eq.${password}&select=*`,
      {
        headers: {
          'apikey': serviceKey,
          'Authorization': `Bearer ${serviceKey}`
        }
      }
    )

    const users = await userResponse.json()
    const user = users[0]

    if (!user) {
      return new Response(JSON.stringify({
        success: false,
        message: 'اسم المستخدم أو كلمة السر خطأ'
      }), { headers })
    }

    if (user.device_id && user.device_id !== deviceId) {
      return new Response(JSON.stringify({
        success: false,
        message: 'هذا الحساب مستخدم على جهاز آخر'
      }), { headers })
    }

    await fetch(`${supabaseUrl}/rest/v1/users?id=eq.${user.id}`, {
      method: 'PATCH',
      headers: {
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        device_id: deviceId,
        last_login: new Date().toISOString()
      })
    })

    const token = btoa(JSON.stringify({
      userId: user.id,
      username: user.username,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000
    }))

    return new Response(JSON.stringify({
      success: true,
      token: token,
      user: { id: user.id, username: user.username }
    }), { headers })
  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      message: 'خطأ في الخادم'
    }), { headers })
  }
})
