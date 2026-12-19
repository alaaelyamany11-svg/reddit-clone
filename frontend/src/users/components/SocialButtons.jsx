
import { FaApple } from "react-icons/fa";
import { FiSmartphone, FiLink } from "react-icons/fi";
import GoogleSignIn from "./GoogleSignIn";

function SocialButtons({ mode, setMessage, setLoading, loading }) {

    function unavailable(feature) {
        setMessage(`${feature} is not available yet`);
    }

    return (
        <div className="social-buttons">

            <button
                type="button"
                className="social-button"
                onClick={() => unavailable(`Phone ${mode}`)}
            >
                <span className="social-icon">
                    <FiSmartphone size={20} />
                </span>

                Continue with phone number
            </button>

            <GoogleSignIn
                setMessage={setMessage}
                setLoading={setLoading}
                loading={loading}
            />

            <button
                type="button"
                className="social-button"
                onClick={() => unavailable(`Apple ${mode}`)}
            >
                <span className="social-icon">
                    <FaApple size={22} />
                </span>

                Continue with Apple
            </button>

            {mode === "login" && (
                <button
                    type="button"
                    className="social-button"
                    onClick={() => unavailable("Email link")}
                >
                    <span className="social-icon">
                        <FiLink size={20} />
                    </span>

                    Email me a one-time link
                </button>
            )}

        </div>
    );
}

export default SocialButtons;
