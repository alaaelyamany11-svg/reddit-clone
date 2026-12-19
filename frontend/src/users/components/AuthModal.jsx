
import { FiX } from "react-icons/fi";

function AuthModal({ children }) {
    return (
        <div className="auth-overlay">
            <div className="auth-container">

                <button
                    type="button"
                    className="auth-close"
                    aria-label="Close"
                    onClick={() => window.location.href = "/"}
                >
                    <FiX />
                </button>

                {children}

            </div>
        </div>
    );
}

export default AuthModal;
