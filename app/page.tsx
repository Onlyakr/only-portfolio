import Intro from "@/components/chapters/intro";
import { chapters } from "@/lib/chapters";

// Only the opening frame is live while the bust is being tuned. The other
// chapters wait in components/chapters.
const Home = () => <Intro chapter={chapters[0]} />;
export default Home;
