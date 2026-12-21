import { GoogleLogin } from "@react-oauth/google";
import { API_URL } from "../../apiConfig";

function GoogleSignIn({ setMessage, setLoading, loading }) {

    async function handleGoogleLogin(credentialResponse) {
        if (loading) return;

        setMessage("");
        setLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/auth/google`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        credential: credentialResponse.credential
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message);
                return;
            }

            sessionStorage.removeItem("demoUser");
            sessionStorage.setItem("token", data.token);

            window.location.href = "/profile";

        } catch {
            setMessage("Google authentication failed");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{
            display: "flex",
            justifyContent: "center",
            width: "100%"
        }}>
            <GoogleLogin
                onSuccess={handleGoogleLogin}
                onError={() =>
                    setMessage("Google authentication failed")
                }
                theme="filled_black"
                shape="pill"
                size="large"
                text="continue_with"
                width="300"
            />
        </div>
    );
}

export default GoogleSignIn;