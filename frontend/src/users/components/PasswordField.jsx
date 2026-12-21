
import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

function PasswordField({ password, setPassword, minLength }) {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="password-field">

            <input
                type={showPassword ? "text" : "password"}
                placeholder="Password *"
                aria-label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={minLength}
                required
            />

            <button
                type="button"
                className="password-toggle"
                aria-label={
                    showPassword ? "Hide password" : "Show password"
                }
                onClick={() => setShowPassword(!showPassword)}
            >
                {showPassword ? (
                    <FiEyeOff size={20} />
                ) : (
                    <FiEye size={20} />
                )}
            </button>

        </div>
    );
}

export default PasswordField;
