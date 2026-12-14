import { Link } from 'react-router-dom';
import logo from '../assets/vynzo-logo.svg';

function Brand({ compact = false }) {
  return (
    <Link className="brand" to="/" aria-label="VYNZO home">
      <img src={logo} alt="VYNZO" className={compact ? 'brand__logo brand__logo--compact' : 'brand__logo'} />
    </Link>
  );
}

export default Brand;
