
export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", {
      status: 405
    });
  }

  try {
    const {
      code,
      code_verifier,
      redirect_uri
    } = await req.json();

    const client_id = process.env.DERIV_CLIENT_ID;
    const allowedRedirect = process.env.DERIV_REDIRECT_URI;

    if (!client_id || !code || !code_verifier || !redirect_uri) {
      return Response.json({
        error: "Missing required OAuth information."
      }, { status: 400 });
    }

    if (redirect_uri !== allowedRedirect) {
      return Response.json({
        error: "Invalid redirect URL."
      }, { status: 400 });
    }

    const body = new URLSearchParams({
      grant_type: "authorization_code",
      client_id,
      code,
      code_verifier,
      redirect_uri
    });

    const response = await fetch(
      "https://auth.deriv.com/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body
      }
    );

    const data = await response.json();

    return Response.json(data, {
      status: response.status
    });

  } catch {
    return Response.json({
      error: "Deriv login exchange failed."
    }, { status: 500 });
  }
};
