/* ==========================================================================
   HER Club · JSON-Driven Scientific Blog Viewer (other_pages/blog/blog.js)
   - Reads and parses a single blog JSON payload where `content` is a string
   - Priority: 1. #blogJsonSource (backend-injected JSON)
               2. ?src=<path-to-json> query param (safe relative or https URL)
               3. ?id=<blog-id> lookup (components/blogs_sample.json + fallback)
               4. Default blog.json (with file:// CORS fallback so it always opens!)
   - Exposes window.HERBlogViewer.loadJson(jsonOrObj) / loadFromUrl(url)
   ========================================================================== */

(function () {
  'use strict';

  const R = window.HERBlogRenderer;
  const DEFAULT_JSON_URL = 'blog.json';
  let currentBlogData = null;

  const DOMAIN_GRADIENTS = {
    quantum: 'var(--g-h)',
    ai_vision: 'linear-gradient(135deg,#06281c,#1db954 55%,#ffff8a)',
    remote_sensing: 'linear-gradient(135deg,#12151f,#34456b 40%,#b3182f 70%,#ffc2ab)',
    hardware_security: 'linear-gradient(135deg,#1c2a10,#7d8a12 55%,#f1e27a)',
    nanoelectronics_vlsi: 'linear-gradient(135deg,#4a1050,#b3345f 40%,#f9a35a 72%,#ffd7bf)',
    spintronics: 'linear-gradient(135deg,#1a1450,#6b3fc0 40%,#f857d0 75%,#ffc2c8)',
    robotics: 'linear-gradient(135deg,#3b2414,#a8842c 55%,#fdeeb4)'
  };

  const DEFAULT_ARTICLE_CONTENT = `# BLOG HEADING

[TOC]

> [!ABSTRACT]
> This technical note demonstrates **BB84 Quantum Key Distribution** state preparation on **IBM Qiskit**, evaluating theoretical Quantum Bit Error Rate (QBER) thresholds[^1] and hybrid post-quantum encapsulation using ML-KEM-768[^2].

Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since 1966, when designers at Letraset and James Mosley, the librarian at St Bride Printing Library in London, took a 1914 Cicero translation and scrambled it to make dummy text for Letraset's Body Type sheets. It has survived not only many decades, but also the leap into electronic typesetting, remaining ==essentially unchanged==.

![Quantum Circuit Entanglement Diagram](images/quantum_ban.png "Simulated BB84 Quantum State Preparation")

## Circuit Synthesis & Basis Reconciliation

When simulating **BB84 Quantum Key Distribution** in **IBM Qiskit**, Alice encodes classical bits into non-orthogonal quantum states across the rectilinear ($Z$) and diagonal ($X$) bases before transmitting them over a quantum channel:

$$|+\\rangle = \\frac{1}{\\sqrt{2}}(|0\\rangle + |1\\rangle), \\qquad |-\\rangle = \\frac{1}{\\sqrt{2}}(|0\\rangle - |1\\rangle) \\tag{1}$$

> [!THEOREM] No-Cloning Theorem (Wootters–Zurek, 1982)
> There exists no unitary operator $U$ capable of copying an arbitrary unknown quantum state $|\\psi\\rangle$ such that $U(|\\psi\\rangle \\otimes |0\\rangle) = |\\psi\\rangle \\otimes |\\psi\\rangle$ for all $|\\psi\\rangle \\in \\mathcal{H}$.

\`\`\`python
from qiskit import QuantumCircuit

# Prepare qubit in diagonal superposition state |+>
qc = QuantumCircuit(1, 1)
qc.h(0)
qc.barrier()
qc.measure(0, 0)
print(qc.draw())
\`\`\`

### Protocol Transmission Pipeline

\`\`\`mermaid
flowchart LR
    A["Alice: Random Bits & Bases (Z / X)"] --> B["Quantum Channel (Fiber / Free-Space)"]
    B --> C["Bob: Random Basis Measurement"]
    C --> D["Classical Sifting & QBER Check"]
    D --> E["Hybrid ML-KEM-768 Key Derivation"]
\`\`\`

<details>
<summary>Expand Derivation: Intercept-Resend QBER Bound</summary>

When an eavesdropper (Eve) measures in a randomly chosen basis, she guesses incorrectly with probability $P = 0.5$. In those instances, Bob's subsequent measurement in Alice's original basis yields an inverted bit with conditional probability $0.5$, producing an overall error rate:

$$\\text{QBER}_{\\text{Eve}} = \\frac{1}{2} \\times \\frac{1}{2} = 0.25 \\quad (25\\%)$$

</details>

### Protocol Benchmarks & Checklist

| Metric | Ideal Channel | With Intercept-Resend Eve | Status |
| :--- | :---: | :---: | :--- |
| Key Sifting Efficiency | $50.0\\%$ | $50.0\\%$ | Verified |
| Expected QBER | $< 1.5\\%$ | $\\approx 25.0\\%$ | Alert Triggered |
| Post-Quantum Hybrid | $\\text{ML-KEM-768}$ | $\\text{ML-KEM-768}$ | Active |

- [x] Initialize 1024-shot \`AerSimulator\` backend
- [x] Verify sifted key correlation across matching bases
- [ ] Benchmark lattice-based key encapsulation overhead

[^1]: C. H. Bennett and G. Brassard, *"Quantum cryptography: Public key distribution and coin tossing,"* Proceedings of IEEE International Conference on Computers, Systems and Signal Processing, pp. 175–179, 1984.
[^2]: NIST FIPS 203, *"Module-Lattice-Based Key-Encapsulation Mechanism Standard (ML-KEM),"* National Institute of Standards and Technology, 2024.`;

  const DEFAULT_BLOG_PAYLOAD = {
    title: 'Simulating BB84 Quantum Key Distribution on IBM Qiskit',
    author: 'MOUKTIK PANDA',
    authorUrl: '../../profiles/student_profile.html',
    date: '26 November 2026',
    domainToken: 'var(--g-h)',
    tags: ['Quantum Cryptography', 'PQC', 'IBM Qiskit'],
    coverUrl: 'images/blogSamp.png',
    slug: 'blog-qiskit-bb84-01',
    recentArticles: [
      {
        title: 'Lattice-Based Cryptography & NIST PQC Migration',
        author: 'Arman Rath',
        authorUrl: '../../profiles/student_profile.html',
        date: '22 November 2026',
        url: 'blog.html?id=blog-pqc-lattice-02',
        tags: ['Quantum Cryptography', 'PQC']
      },
      {
        title: 'Quantum Random Number Generation Using Hadamard Gates',
        author: 'Mouktik Panda',
        authorUrl: '../../profiles/student_profile.html',
        date: '14 November 2026',
        url: 'blog.html?id=blog-qrng-hadamard-03',
        tags: ['Quantum Cryptography', 'IBM Qiskit', 'PQC']
      },
      {
        title: 'Multimodal Infrared & Visible Image Fusion for Night Surveillance',
        author: 'Mouktik Panda',
        authorUrl: '../../profiles/student_profile.html',
        date: '25 November 2026',
        url: 'blog.html?id=blog-vision-fusion-04',
        tags: ['Image Fusion', 'Deep Learning']
      }
    ],
    content: DEFAULT_ARTICLE_CONTENT
  };

  const SAMPLE_CONTENTS_BY_ID = {
  "blog-qiskit-bb84-01": "# Simulating BB84 Quantum Key Distribution on IBM Qiskit\n\n[TOC]\n\n> [!ABSTRACT]\n> This technical note demonstrates **BB84 Quantum Key Distribution** state preparation on **IBM Qiskit**, evaluating theoretical Quantum Bit Error Rate (QBER) thresholds[^1] and hybrid post-quantum key confirmation using ML-KEM-768[^2].\n\n## Optical State Preparation & Basis Selection\n\nAlice encodes classical bits into non-orthogonal photon polarization states across the rectilinear ($Z$) and diagonal ($X$) bases before transmitting them over a noisy depolarizing quantum channel:\n\n$$|+\\rangle = \\frac{1}{\\sqrt{2}}(|0\\rangle + |1\\rangle), \\qquad |-\\rangle = \\frac{1}{\\sqrt{2}}(|0\\rangle - |1\\rangle) \\tag{1}$$\n\n```python\nfrom qiskit import QuantumCircuit\n\ndef encode_bb84_qubit(bit: int, basis: int) -> QuantumCircuit:\n    qc = QuantumCircuit(1, 1)\n    if bit == 1:\n        qc.x(0)\n    if basis == 1:  # Hadamard basis (X)\n        qc.h(0)\n    qc.barrier()\n    return qc\n```\n\n### Protocol Transmission Pipeline\n\n```mermaid\nflowchart LR\n    A[\"Alice: Random Bits & Bases\"] --> B[\"Quantum Channel (Fiber)\"]\n    B --> C[\"Bob: Random Measurement\"]\n    C --> D[\"Public Basis Sifting\"]\n    D --> E[\"Privacy Amplification\"]\n```\n\n### Channel Error Benchmarks\n\n| Channel Condition | Key Sifting Efficiency | Measured QBER | Status |\n| :--- | :---: | :---: | :--- |\n| Ideal Optical Fiber | $50.0\\%$ | $< 1.2\\%$ | Passed |\n| Intercept-Resend Eve | $50.0\\%$ | $\\approx 25.0\\%$ | Aborted |\n\n[^1]: C. H. Bennett and G. Brassard, *\"Quantum cryptography: Public key distribution and coin tossing,\"* IEEE CSSP, 1984.\n[^2]: NIST FIPS 203, *\"Module-Lattice-Based Key-Encapsulation Mechanism Standard (ML-KEM),\"* 2024.",
  "blog-pqc-lattice-02": "# Lattice-Based Cryptography & NIST PQC Migration\n\n[TOC]\n\n> [!ABSTRACT]\n> With large-scale quantum computers threatening RSA and ECC via Shor's algorithm, **Module Learning With Errors (MLWE)** forms the mathematical foundation of **ML-KEM (Kyber)** and **ML-DSA (Dilithium)** standardized by NIST[^1].\n\n## Hard Lattice Problems Over Polynomial Rings\n\nUnlike integer factorization, lattice reduction algorithms such as BKZ face exponential complexity when solving Shortest Vector Problems (SVP) over quotient rings $R_q = \\mathbb{Z}_q[X]/(X^n + 1)$:\n\n$$\\mathbf{b} = \\mathbf{A}\\mathbf{s} + \\mathbf{e} \\pmod{q}, \\qquad \\|\\mathbf{e}\\|_\\infty \\le \\eta \\tag{1}$$\n\n> [!THEOREM] Worst-Case to Average-Case Reduction\n> Solving random MLWE instances in polynomial time implies an efficient quantum algorithm for approximating SIVP within polynomial factors in general module lattices.\n\n```python\nimport numpy as np\n\ndef mlwe_sample(A: np.ndarray, s: np.ndarray, e: np.ndarray, q: int = 3329):\n    \"\"\"Compute noisy linear ring sample b = A*s + e mod q.\"\"\"\n    return (A @ s + e) % q\n```\n\n### Hybrid TLS 1.3 Key Exchange Flow\n\n```mermaid\nflowchart LR\n    C[\"Client Hello (X25519 + ML-KEM-768)\"] --> S[\"Server Encapsulation\"]\n    S --> K[\"HKDF Transcript Mix\"]\n    K --> T[\"Post-Quantum Record Keys\"]\n```\n\n### Parameter Set Tradeoffs\n\n| Algorithm | NIST Level | Public Key (Bytes) | Ciphertext / Sig (Bytes) |\n| :--- | :---: | :---: | :---: |\n| ML-KEM-512 | Level 1 | $800$ | $768$ |\n| ML-KEM-768 | Level 3 | $1184$ | $1088$ |\n| ML-DSA-65 | Level 3 | $1952$ | $3309$ |\n\n[^1]: J. Bos et al., *\"CRYSTALS-Kyber: a CCA-secure module-lattice-based KEM,\"* IEEE EuroS&P, 2018.",
  "blog-qrng-hadamard-03": "# Quantum Random Number Generation Using Hadamard Gates\n\n[TOC]\n\n> [!ABSTRACT]\n> True randomness is indispensable for cryptographic nonces and Monte Carlo integration. Applying a Hadamard gate to $|0\\rangle$ prepares an unbiased superposition whose projective measurement yields **information-theoretically unpredictable entropy**[^1].\n\n## Superposition Born-Rule Entropy\n\nFor a register of $k$ qubits initialized in $|0\\rangle^{\\otimes k}$, parallel Hadamard transforms produce a uniform superposition across all $2^k$ basis bitstrings:\n\n$$H^{\\otimes k}|0\\rangle^{\\otimes k} = \\frac{1}{\\sqrt{2^k}}\\sum_{x=0}^{2^k - 1} |x\\rangle, \\qquad P(x) = \\frac{1}{2^k} \\tag{1}$$\n\n```python\nfrom qiskit import QuantumCircuit\n\ndef build_qrng_circuit(num_qubits: int = 8) -> QuantumCircuit:\n    qc = QuantumCircuit(num_qubits, num_qubits)\n    qc.h(range(num_qubits))\n    qc.measure(range(num_qubits), range(num_qubits))\n    return qc\n```\n\n### Bias Debiased Von Neumann Extractor\n\n```mermaid\nflowchart TD\n    Q[\"Raw Qiskit Measurement Stream\"] --> V[\"Pairwise Bit Grouping\"]\n    V --> D{\"Bits Differ? (01 / 10)\"}\n    D -- \"01 -> 0, 10 -> 1\" --> OUT[\"NIST SP 800-90B Pool\"]\n    D -- \"00 / 11\" --> DROP[\"Discard Sample\"]\n```\n\n### NIST Statistical Test Suite Results\n\n| Statistical Test | Raw QPU Bitstream p-value | Debiased Stream p-value | Verdict |\n| :--- | :---: | :---: | :--- |\n| Frequency Monobit | $0.041$ | $0.684$ | Pass |\n| Block Frequency | $0.119$ | $0.712$ | Pass |\n| Approximate Entropy | $0.088$ | $0.549$ | Pass |\n\n[^1]: M. Herrero-Collantes and J. C. Garcia-Escartin, *\"Quantum random number generators,\"* Rev. Mod. Phys., 2017.",
  "blog-vision-fusion-04": "# Multimodal Infrared & Visible Image Fusion for Night Surveillance\n\n[TOC]\n\n> [!ABSTRACT]\n> Low-light autonomous surveillance struggles when visible-spectrum cameras lose contrast. **Infrared-Visible Image Fusion (IVIF)** combines thermal radiation targets from LWIR sensors with fine texture gradients from RGB frames[^1].\n\n## Dual-Branch Encoder with Structural Loss\n\nWe decompose source images $I_{\\text{vi}}$ and $I_{\\text{ir}}$ into shared structure and modality-specific thermal saliency features, minimizing a composite gradient and intensity objective:\n\n$$\\mathcal{L}_{\\text{total}} = \\|\\mathbf{I}_f - \\max(\\mathbf{I}_{\\text{ir}}, \\mathbf{I}_{\\text{vi}})\\|_1 + \\lambda \\|\\nabla \\mathbf{I}_f - \\max(|\\nabla \\mathbf{I}_{\\text{ir}}|, |\\nabla \\mathbf{I}_{\\text{vi}}|)\\|_1 \\tag{1}$$\n\n```python\nimport torch\nimport torch.nn.functional as F\n\ndef fusion_intensity_loss(fused: torch.Tensor, ir: torch.Tensor, vis: torch.Tensor) -> torch.Tensor:\n    target = torch.maximum(ir, vis)\n    return F.l1_loss(fused, target)\n```\n\n### Multi-Scale Feature Fusion Graph\n\n```mermaid\nflowchart LR\n    VIS[\"Visible Image (Y Channel)\"] --> E1[\"Texture Encoder\"]\n    IR[\"Thermal IR Frame\"] --> E2[\"Thermal Saliency Encoder\"]\n    E1 --> F[\"Cross-Attention Fusion\"]\n    E2 --> F\n    F --> DEC[\"Detail Decoder -> Fused Output\"]\n```\n\n### Benchmark Metrics (MSRS Dataset)\n\n| Method | Entropy (EN) | Mutual Information (MI) | SSIM |\n| :--- | :---: | :---: | :---: |\n| DenseFuse | $6.42$ | $3.18$ | $0.89$ |\n| Cross-Attention IVIF | $7.09$ | $4.04$ | $0.93$ |\n\n[^1]: J. Ma et al., *\"FusionGAN: A generative adversarial network for infrared and visible image fusion,\"* Information Fusion, 2019.",
  "blog-vision-underwater-05": "# Correcting Color Cast & Turbidity in Underwater Vision Pipelines\n\n[TOC]\n\n> [!ABSTRACT]\n> Wavelength-dependent absorption in water attenuates red photons far faster than blue-green wavelengths, producing severe cyan casts and suspended-particulate backscatter that degrade underwater detection[^1].\n\n## Physical Image Formation & Dark Channel Compensation\n\nUnder the Jaffe-McGlamery formation model, the observed underwater radiance $\\mathbf{I}_c(x)$ combines attenuated scene radiance $\\mathbf{J}_c(x)$ with depth-dependent backscatter $\\mathbf{B}_c$:\n\n$$\\mathbf{I}_c(x) = \\mathbf{J}_c(x) e^{-\\beta_c(\\lambda) d(x)} + \\mathbf{B}_c^\\infty \\left(1 - e^{-\\beta_c(\\lambda) d(x)}\\right) \\tag{1}$$\n\n```python\nimport numpy as np\n\ndef red_channel_compensate(rgb: np.ndarray, alpha: float = 1.0) -> np.ndarray:\n    img = rgb.astype(np.float32) / 255.0\n    r, g = img[..., 0], img[..., 1]\n    img[..., 0] = np.clip(r + alpha * (g.mean() - r.mean()) * (1.0 - r) * g, 0.0, 1.0)\n    return (img * 255).astype(np.uint8)\n```\n\n### Underwater Restoration Pipeline\n\n```mermaid\nflowchart LR\n    RAW[\"Raw ROV Frame\"] --> WB[\"Red-Channel Compensation\"]\n    WB --> DCP[\"UDCP Backscatter Removal\"]\n    DCP --> CLAHE[\"Lab CLAHE Contrast\"]\n    CLAHE --> DET[\"YOLOv8 Marine Object Detector\"]\n```\n\n### UIEB Benchmark Evaluation\n\n| Pipeline Stage | UIQM Score | UCIQE | Detection mAP@50 |\n| :--- | :---: | :---: | :---: |\n| Raw Frame | $1.94$ | $0.46$ | $61.3\\%$ |\n| Physics-Guided + CNN | $3.28$ | $0.63$ | $84.7\\%$ |\n\n[^1]: D. Akkaynak and T. Treibitz, *\"Sea-thru: A method for removing water from underwater images,\"* IEEE CVPR, 2019.",
  "blog-vision-edge-06": "# Real-Time Assistive Scene Narration on Embedded Edge Devices\n\n[TOC]\n\n> [!ABSTRACT]\n> Low-latency wearable navigation aids for visually impaired users require quantized vision-language perception running strictly within a $15\\,\\text{W}$ embedded power envelope on Jetson Orin Nano[^1].\n\n## Quantized INT8 TensorRT Inference\n\nBy fusing depth estimation with open-vocabulary obstacle segmentation via INT8 post-training calibration, inference latency remains bounded under the audio cue budget ($< 45\\,\\text{ms}$):\n\n$$\\text{FPS}_{\\text{effective}} = \\frac{1000}{t_{\\text{capture}} + t_{\\text{INT8}} + t_{\\text{TTS}}} \\ge 22\\,\\text{Hz} \\tag{1}$$\n\n```python\ndef build_spatial_alert(label: str, dist_m: float, azimuth_deg: float) -> str:\n    clock_dir = \"ahead\" if abs(azimuth_deg) < 15 else (\"left\" if azimuth_deg < 0 else \"right\")\n    return f\"Caution: {label} {dist_m:.1f} meters {clock_dir}.\"\n```\n\n### Wearable Edge Inference Architecture\n\n```mermaid\nflowchart LR\n    CAM[\"Stereo RGB-D Camera\"] --> TRT[\"TensorRT INT8 Obstacle Engine\"]\n    TRT --> FUSE[\"Hazard Priority Filter\"]\n    FUSE --> TTS[\"Bone-Conduction Spatial Audio\"]\n```\n\n### Latency Breakdown (Jetson Orin Nano 15W)\n\n| Precision Mode | Model Size | Inference Latency | Power Draw |\n| :--- | :---: | :---: | :---: |\n| FP32 Baseline | $94.2\\,\\text{MB}$ | $78.4\\,\\text{ms}$ | $14.8\\,\\text{W}$ |\n| INT8 TensorRT | $24.1\\,\\text{MB}$ | $19.6\\,\\text{ms}$ | $10.2\\,\\text{W}$ |\n\n[^1]: R. Jacob et al., *\"Quantization and training of neural networks for efficient integer-arithmetic-only inference,\"* CVPR, 2018.",
  "blog-hwsec-puf-07": "# Designing Noise-Resilient Arbiter PUFs on Xilinx FPGAs\n\n[TOC]\n\n> [!ABSTRACT]\n> Physically Unclonable Functions (PUFs) extract cryptographic root identities directly from nanoscale silicon manufacturing delay skews, eliminating vulnerable non-volatile key storage[^1].\n\n## Delay-Line Challenge-Response Dynamics\n\nAn $N$-stage Arbiter PUF races two symmetric multiplexer paths modulated by challenge vector $C \\in \\{0, 1\\}^N$, resolving the final bit from cumulative stage delay skews $\\Delta_i$:\n\n$$\\Delta_{\\text{total}} = \\sum_{i=1}^{N} \\Phi_i(C) \\cdot w_i, \\qquad R = \\mathbb{I}(\\Delta_{\\text{total}} > 0) \\tag{1}$$\n\n```verilog\nmodule arbiter_latch (\n    input  wire path_top,\n    input  wire path_bot,\n    output reg  response_bit\n);\n    always @(posedge path_bot) begin\n        response_bit <= path_top;\n    end\nendmodule\n```\n\n### FPGA Symmetry & BCH Helper Pipeline\n\n```mermaid\nflowchart LR\n    CH[\"64-bit Challenge\"] --> MUX[\"Symmetric LUT Switch Stages\"]\n    MUX --> ARB[\"RS-Latch Arbiter\"]\n    ARB --> BCH[\"BCH Error Correction\"]\n    BCH --> KEY[\"256-bit Device Key\"]\n```\n\n### Silicon Evaluation Across Artix-7 Chips\n\n| Temperature Range | Raw Intra-HD | Post-BCH Failure Rate | Inter-Chip Uniqueness |\n| :--- | :---: | :---: | :---: |\n| $25^\\circ\\text{C}$ Nominal | $2.1\\%$ | $< 10^{-7}$ | $49.3\\%$ |\n| $-10^\\circ\\text{C}$ to $75^\\circ\\text{C}$ | $5.8\\%$ | $< 10^{-6}$ | $49.1\\%$ |\n\n[^1]: B. Gassend et al., *\"Silicon physical random functions,\"* ACM CCS, 2002.",
  "blog-hwsec-cpa-08": "# Correlation Power Analysis on Unprotected AES Hardware Cores\n\n[TOC]\n\n> [!ABSTRACT]\n> Even mathematically sound ciphers leak secret subkeys when CMOS switching activity modulates instantaneous supply current, enabling full 128-bit AES key recovery via **Correlation Power Analysis (CPA)**[^1].\n\n## Hamming Weight Leakage Model\n\nUsing Pearson correlation $\\rho(W, H)$ across $T$ captured oscilloscope traces $\\mathbf{W}$ and predicted SubBytes Hamming weights $\\mathbf{H}_{k}$, the true key byte $k^*$ maximizes linear correlation at the clock edge of Round 1:\n\n$$\\rho_{k, t} = \\frac{\\sum_{i=1}^{N} (H_{i,k} - \\bar{H}_k)(W_{i,t} - \\bar{W}_t)}{\\sqrt{\\sum (H_{i,k} - \\bar{H}_k)^2 \\sum (W_{i,t} - \\bar{W}_t)^2}} \\tag{1}$$\n\n```python\nimport numpy as np\n\ndef recover_aes_byte(traces: np.ndarray, hyp_hw: np.ndarray) -> int:\n    \"\"\"Return key hypothesis maximizing peak absolute Pearson correlation.\"\"\"\n    corr_peaks = [np.max(np.abs([np.corrcoef(hyp_hw[:, k], traces[:, t])[0, 1]\n                  for t in range(traces.shape[1])])) for k in range(256)]\n    return int(np.argmax(corr_peaks))\n```\n\n### Side-Channel Capture Bench\n\n```mermaid\nflowchart LR\n    FPGA[\"AES-128 Victim Core\"] --> SHUNT[\"10-Ohm Shunt Probe\"]\n    SHUNT --> SCOPE[\"1 GS/s Oscilloscope\"]\n    SCOPE --> CPA[\"Python Pearson CPA Engine\"]\n```\n\n### Key Recovery vs Countermeasures\n\n| AES Implementation | Traces to First Byte | Traces to Full 128-bit Key |\n| :--- | :---: | :---: |\n| Unprotected Iterative AES | $180$ traces | $420$ traces |\n| First-Order TI Masked AES | $> 50,000$ traces | Not recovered |\n\n[^1]: E. Brier, C. Clavier, and F. Olivier, *\"Correlation power analysis with a leakage model,\"* CHES, 2004.",
  "blog-hwsec-trojan-09": "# Detecting Triggered Hardware Trojans via Path-Delay Fingerprinting\n\n[TOC]\n\n> [!ABSTRACT]\n> Offshored ASIC fabrication introduces stealthy dormant Trojan payloads that evade functional ATPG testing. **Path-Delay Fingerprinting** isolates malicious capacitive loading through high-resolution ring-oscillator timing monitors[^1].\n\n## Parasitic Delay Deviation Model\n\nAdding trigger logic to a critical register-to-register path $P_j$ increases node capacitance $\\Delta C_{\\text{trojan}}$, inducing an observable timing skew relative to a golden chip covariance ellipsoid:\n\n$$\\delta d(P_j) = d_{\\text{DUT}}(P_j) - \\mu_{\\text{golden}}(P_j) > \\tau_{\\text{PVT}} \\tag{1}$$\n\n```python\nimport numpy as np\n\ndef mahalanobis_score(sample: np.ndarray, mean: np.ndarray, inv_cov: np.ndarray) -> float:\n    diff = sample - mean\n    return float(np.sqrt(diff.T @ inv_cov @ diff))\n```\n\n### Golden Signature Screening Flow\n\n```mermaid\nflowchart LR\n    RO[\"On-Die Ring Oscillators\"] --> PCA[\"PCA Process Calibration\"]\n    PCA --> MD[\"Mahalanobis Outlier Test\"]\n    MD --> PASS[\"Trojan-Free Die / Flagged Die\"]\n```\n\n### Detection Sensitivity vs Trojan Area\n\n| Trojan Overhead | PCA Explained Var | False Positive Rate | Detection Rate |\n| :--- | :---: | :---: | :---: |\n| $0.25\\%$ Gates | $97.2\\%$ | $1.1\\%$ | $96.4\\%$ |\n| $0.05\\%$ Gates | $97.2\\%$ | $1.8\\%$ | $89.0\\%$ |\n\n[^1]: Y. Jin and Y. Makris, *\"Hardware Trojan detection using path delay fingerprint,\"* IEEE HOST, 2008.",
  "blog-vlsi-openlane-10": "# From Verilog to Tapeout-Ready GDSII Using OpenLane & Sky130\n\n[TOC]\n\n> [!ABSTRACT]\n> Open-source silicon toolchains now automate synthesis, floorplanning, clock-tree synthesis (CTS), and DRC/LVS signoff for the **SkyWater 130nm PDK**, allowing student teams to tape out real ASICs[^1].\n\n## Static Timing Analysis & Clock Uncertainty\n\nPost-routing setup constraints verify that register-to-register propagation delay plus clock skew and uncertainty stays safely below the target clock period $T_{\\text{clk}}$:\n\n$$T_{\\text{cq}} + t_{\\text{comb,max}} + t_{\\text{setup}} \\le T_{\\text{clk}} + t_{\\text{skew}} - t_{\\text{jitter}} \\tag{1}$$\n\n```json\n{\n  \"DESIGN_NAME\": \"her_alu_core\",\n  \"VERILOG_FILES\": \"dir::src/*.v\",\n  \"CLOCK_PORT\": \"clk\",\n  \"CLOCK_PERIOD\": 12.5,\n  \"FP_CORE_UTIL\": 45\n}\n```\n\n### Automated RTL-to-GDSII Flow\n\n```mermaid\nflowchart LR\n    RTL[\"Verilog RTL + SDC\"] --> YOS[\"Yosys Synthesis\"]\n    YOS --> FP[\"Floorplan & PDN\"]\n    FP --> PL[\"RePlAce + OpenDP\"]\n    PL --> TR[\"TritonRoute + Magic DRC\"]\n```\n\n### Signoff Summary (Sky130 HD)\n\n| Metric | Target | Measured Signoff | Margin |\n| :--- | :---: | :---: | :---: |\n| Core Clock | $80\\,\\text{MHz}$ | $86.2\\,\\text{MHz}$ | $+0.9\\,\\text{ns}$ WNS |\n| DRC Violations | $0$ | $0$ | Clean |\n\n[^1]: T. Edwards et al., *\"OpenLane: An automated RTL to GDSII flow,\"* WOSET, 2020.",
  "blog-vlsi-systolic-11": "# Quantized Matrix Multiplication on Custom RISC-V AI Accelerators\n\n[TOC]\n\n> [!ABSTRACT]\n> Custom **RISC-V vector extensions** coupled with weight-stationary $8\\times 8$ INT8 systolic arrays achieve $>10\\times$ energy-delay product gains over scalar embedded cores for edge inference[^1].\n\n## Systolic PE Dataflow Analysis\n\nEach processing element multiplies signed INT8 activations $a_{i,k}$ and weights $b_{k,j}$ into a 32-bit saturating accumulator $C_{i,j}$:\n\n$$C_{i,j} = \\sum_{k=0}^{K-1} a_{i,k} \\cdot b_{k,j}, \\qquad \\text{OPS/cycle} = 2 \\times M^2 \\tag{1}$$\n\n```verilog\nalways @(posedge clk) begin\n    if (clear_acc) acc <= 32'sd0;\n    else           acc <= acc + ($signed(act_in) * $signed(wt_reg));\n    act_out <= act_in;\nend\n```\n\n### SoC Systolic Tile Interconnect\n\n```mermaid\nflowchart LR\n    CPU[\"RISC-V Scalar Core\"] --> DMA[\"AXI4 Burst DMA\"]\n    DMA --> SPM[\"Scratchpad SRAM\"]\n    SPM --> SYS[\"8x8 INT8 Systolic Array\"]\n    SYS --> ACC[\"ReLU / Quantize Out\"]\n```\n\n### Energy Efficiency Comparison\n\n| Compute Engine | Throughput (GOPS/W) | Utilization on 3x3 Conv |\n| :--- | :---: | :---: |\n| Scalar RV32IMC | $11.4$ | $34\\%$ |\n| Custom 8x8 Systolic | $142.8$ | $88\\%$ |\n\n[^1]: N. Jouppi et al., *\"In-datacenter performance analysis of a Tensor Processing Unit,\"* ISCA, 2017.",
  "blog-vlsi-mos2-12": "# MoS2 & 2D-Channel Nanosheets Beyond Sub-3nm Silicon Scaling\n\n[TOC]\n\n> [!ABSTRACT]\n> Atomically thin transition-metal dichalcogenides such as monolayer **$\\text{MoS}_2$** suppress short-channel drain-induced barrier lowering (DIBL) where bulk silicon mobility collapses below $5\\,\\text{nm}$ gate lengths[^1].\n\n## Characteristic Screening Length Advantage\n\nWith body thickness $t_{\\text{ch}} \\approx 0.65\\,\\text{nm}$ and high-$\\kappa$ $\\text{HfO}_2$ gate dielectric, gate-all-around (GAA) 2D nanosheets shrink the natural electrostatic scaling length $\\lambda$:\n\n$$\\lambda = \\sqrt{\\frac{\\varepsilon_{\\text{ch}}}{\\varepsilon_{\\text{ox}}} \\frac{t_{\\text{ch}} t_{\\text{ox}}}{2}} < 1.8\\,\\text{nm} \\tag{1}$$\n\n```python\nimport math\n\ndef natural_length_nm(eps_ch: float, eps_ox: float, t_ch: float, t_ox: float) -> float:\n    return math.sqrt((eps_ch / eps_ox) * (t_ch * t_ox) / 2.0)\n```\n\n### NEGF Quantum Transport Modeling Flow\n\n```mermaid\nflowchart LR\n    GEO[\"Monolayer MoS2 Atomic Lattice\"] --> DFT[\"DFT Bandstructure\"]\n    DFT --> NEGF[\"Self-Consistent NEGF Solver\"]\n    NEGF --> IV[\"Id-Vg & SS Extraction\"]\n```\n\n### Scaling Comparison at $L_g = 5\\,\\text{nm}$\n\n| Channel Material | Thickness | Subthreshold Swing | $I_{\\text{on}} / I_{\\text{off}}$ |\n| :--- | :---: | :---: | :---: |\n| Bulk Strained Si | $5.0\\,\\text{nm}$ | $82\\,\\text{mV/dec}$ | $10^4$ |\n| Monolayer $\\text{MoS}_2$ | $0.65\\,\\text{nm}$ | $63\\,\\text{mV/dec}$ | $>10^6$ |\n\n[^1]: Y. Liu et al., *\"Promises and prospects of two-dimensional transistors,\"* Nature, 2021.",
  "blog-rs-sar-flood-13": "# Rapid Cyclone Flood Mapping with Sentinel-1 SAR Time Series\n\n[TOC]\n\n> [!ABSTRACT]\n> Optical satellites are blinded by thick monsoon cloud cover during cyclonic flooding. **Sentinel-1 C-band SAR** penetrates storms, enabling near-real-time inundation delineation from specular backscatter drops[^1].\n\n## Log-Ratio & Otsu Thresholding Pipeline\n\nCalm standing water reflects radar pulses away from the sensor, creating sharp negative dB drops in co-polarized VV/VH backscatter $\\sigma^0$:\n\n$$\\Delta \\sigma^0_{\\text{dB}}(x, y) = 10 \\log_{10}\\!\\left(\\frac{\\sigma^0_{\\text{flood}}(x, y)}{\\sigma^0_{\\text{pre}}(x, y)}\\right) \\le -3.2\\,\\text{dB} \\tag{1}$$\n\n```python\nimport numpy as np\n\ndef sar_flood_mask(pre_vv: np.ndarray, post_vv: np.ndarray, thresh_db: float = -3.0):\n    ratio_db = 10.0 * np.log10((post_vv + 1e-6) / (pre_vv + 1e-6))\n    return ratio_db <= thresh_db\n```\n\n### Cloud-Free Disaster Mapping Flow\n\n```mermaid\nflowchart LR\n    S1[\"Sentinel-1 GRD (VV/VH)\"] --> CAL[\"Radiometric Calibration & Lee Filter\"]\n    CAL --> TER[\"SRTM Terrain Correction\"]\n    TER --> OTSU[\"Adaptive Threshold Mask\"]\n    OTSU --> GIS[\"District Flood Extent Vector\"]\n```\n\n### Odisha Coastal Validation Summary\n\n| Basin Region | SAR Flooded Area | Cloud Cover | Overall Kappa |\n| :--- | :---: | :---: | :---: |\n| Mahanadi Delta | $418\\,\\text{km}^2$ | $94\\%$ Optical / $0\\%$ SAR Blocked | $0.89$ |\n| Baitarani Floodplain | $276\\,\\text{km}^2$ | $88\\%$ Optical / $0\\%$ SAR Blocked | $0.86$ |\n\n[^1]: F. Bioresita et al., *\"A method for automatic and rapid mapping of water surfaces from Sentinel-1 imagery,\"* Remote Sensing, 2018.",
  "blog-rs-shoreline-14": "# Tracking Odisha Shoreline Erosion Using Multispectral Indices\n\n[TOC]\n\n> [!ABSTRACT]\n> Decadal coastal dynamics across Odisha's Puri-Konark and Kendrapara sectors can be quantified reproducibly using cloud-free **Modified Normalized Difference Water Index (MNDWI)** composites[^1].\n\n## Sub-Pixel Land-Water Boundary Extraction\n\nMNDWI enhances open coastal water against bright beach sand by contrasting green reflectance against short-wave infrared (SWIR1) absorption:\n\n$$\\text{MNDWI} = \\frac{\\rho_{\\text{Green}} - \\rho_{\\text{SWIR1}}}{\\rho_{\\text{Green}} + \\rho_{\\text{SWIR1}}} \\tag{1}$$\n\n```python\ndef compute_mndwi(green_band, swir1_band):\n    return (green_band - swir1_band) / (green_band + swir1_band + 1e-6)\n```\n\n### Multi-Year Transect Analysis\n\n```mermaid\nflowchart LR\n    L8[\"Sentinel-2 / Landsat Composites\"] --> MND[\"MNDWI Water Mask\"]\n    MND --> SH[\"Marching Squares Shoreline\"]\n    SH --> DSAS[\"End-Point Rate Transect Regression\"]\n```\n\n### Sector Shoreline Change Rates (2018–2026)\n\n| Coastal Sector | Dominant Trend | Mean Rate (m/yr) | Confidence |\n| :--- | :--- | :---: | :---: |\n| Pentha (Kendrapara) | Accretion (Geotube Protected) | $+1.8\\,\\text{m/yr}$ | $95\\%$ |\n| Satabhaya Belt | Retreat / Erosion | $-4.4\\,\\text{m/yr}$ | $95\\%$ |\n\n[^1]: H. Xu, *\"Modification of normalised difference water index (NDWI) to enhance open water features,\"* Int. J. Remote Sens., 2006.",
  "blog-rs-uhi-15": "# Land Surface Temperature & Urban Heat Islands from Landsat-9\n\n[TOC]\n\n> [!ABSTRACT]\n> Thermal Infrared Sensor (TIRS-2) Band 10 on **Landsat-9** reveals fine-scale intra-urban surface thermal gradients when paired with NDVI-derived surface emissivity correction[^1].\n\n## Single-Channel Emissivity Inversion\n\nBrightness temperature $T_B$ is converted to true Land Surface Temperature (LST) by accounting for pixel vegetation fraction $P_v$ and emissivity $\\varepsilon$:\n\n$$\\text{LST} = \\frac{T_B}{1 + \\left(\\frac{\\lambda T_B}{c_2}\\right)\\ln \\varepsilon}, \\qquad \\varepsilon = 0.004 P_v + 0.986 \\tag{1}$$\n\n```python\nimport math\n\ndef brightness_to_lst(tb_kelvin: float, emissivity: float, lam_um: float = 10.895) -> float:\n    c2 = 14388.0  # um * K\n    return tb_kelvin / (1.0 + (lam_um * tb_kelvin / c2) * math.log(emissivity))\n```\n\n### Thermal Calibration Flow\n\n```mermaid\nflowchart LR\n    B10[\"Landsat-9 TIRS Band 10\"] --> TB[\"Top-of-Atmosphere Temp\"]\n    NDVI[\"OLI NDVI Vegetation Fraction\"] --> EMS[\"Emissivity Map\"]\n    TB --> LST[\"Land Surface Temp (C)\"]\n    EMS --> LST\n```\n\n### Urban Land-Use Thermal Profile\n\n| Land Cover Class | Mean NDVI | Mean Summer LST ($^\\circ\\text{C}$) | SUHI Intensity |\n| :--- | :---: | :---: | :---: |\n| Dense Urban Impervious | $0.14$ | $42.8^\\circ\\text{C}$ | $+5.9^\\circ\\text{C}$ |\n| Campus Tree Canopy | $0.61$ | $36.9^\\circ\\text{C}$ | Baseline |\n\n[^1]: J. A. Sobrino et al., *\"Land surface temperature retrieval from LANDSAT TM 5,\"* Remote Sens. Environ., 2004.",
  "blog-robotics-px4-16": "# Offboard Autonomous Waypoint Control with PX4 & ROS 2\n\n[TOC]\n\n> [!ABSTRACT]\n> Using **PX4 Micro XRCE-DDS** over native **ROS 2 Humble**, onboard companion computers can stream $50\\,\\text{Hz}$ trajectory setpoints directly into the flight controller's position loop without MAVROS serialization overhead[^1].\n\n## Cascaded SE(3) Geometric Trajectory Tracking\n\nDesired position $\\mathbf{p}_d$ and yaw $\\psi_d$ setpoints are translated via the PX4 `TrajectorySetpoint` topic while enforcing a strict heartbeat before arming `OFFBOARD` mode:\n\n$$\\mathbf{f}_d = -k_p (\\mathbf{p} - \\mathbf{p}_d) - k_v (\\mathbf{v} - \\mathbf{v}_d) + m g \\mathbf{e}_3 + m \\ddot{\\mathbf{p}}_d \\tag{1}$$\n\n```python\ndef publish_offboard_setpoint(pub, x: float, y: float, z: float, yaw: float):\n    msg = TrajectorySetpoint()\n    msg.position = [x, y, z]  # NED frame\n    msg.yaw = yaw\n    pub.publish(msg)\n```\n\n### DDS Flight Control Topology\n\n```mermaid\nflowchart LR\n    ROS[\"ROS 2 Planner Node (Jetson)\"] -- \"uXRCE-DDS\" --> PX4[\"PX4 Autopilot FCU\"]\n    PX4 --> ESC[\"DShot ESCs & Brushless Motors\"]\n    PX4 -- \"VehicleOdometry\" --> ROS\n```\n\n### Flight Verification Checklist\n\n| Validation Stage | Rate / Tolerance | Target Environment | Outcome |\n| :--- | :---: | :---: | :--- |\n| Gazebo SITL Figure-8 | $\\pm 0.12\\,\\text{m}$ RMSE | SITL Physics | Verified |\n| Campus Courtyard Hover | $50\\,\\text{Hz}$ Heartbeat | Outdoor VIO + GPS | Stable |\n\n[^1]: PX4 Development Team, *\"ROS 2 User Guide & Micro XRCE-DDS Architecture,\"* Dronecode Foundation, 2025.",
  "blog-robotics-vio-17": "# Visual-Inertial Odometry for GPS-Denied Indoor Rover Navigation\n\n[TOC]\n\n> [!ABSTRACT]\n> Inside industrial corridors and underground tunnels, wheel encoders slip and GNSS vanishes. **Tightly coupled Visual-Inertial Odometry (VIO)** fuses $200\\,\\text{Hz}$ IMU pre-integration with stereo optical features to bound drift[^1].\n\n## Sliding-Window Nonlinear Bundle Adjustment\n\nState estimation minimizes both visual reprojection residuals across keyframe landmarks $\\mathbf{l}_j$ and IMU pre-integration bias factors $\\mathbf{r}_{\\mathcal{B}}$:\n\n$$\\min_{\\mathcal{X}} \\left\\{ \\|\\mathbf{r}_p\\|^2 + \\sum_{k} \\|\\mathbf{r}_{\\mathcal{B}}(\\hat{\\mathbf{z}}_{b_{k+1}}^{b_k}, \\mathcal{X})\\|^2 + \\sum_{(l,j)} \\rho\\!\\left(\\|\\mathbf{r}_{\\mathcal{C}}(\\hat{\\mathbf{z}}_l^{c_j}, \\mathcal{X})\\|^2\\right) \\right\\} \\tag{1}$$\n\n```cpp\n// Check IMU gravity excitation before initializing VIO window\nbool hasSufficientExcitation(double accelStdNorm, int trackedFeatures) {\n    return (accelStdNorm > 0.25) && (trackedFeatures >= 35);\n}\n```\n\n### Sensor Fusion Loop\n\n```mermaid\nflowchart LR\n    IMU[\"200 Hz BMI088 IMU\"] --> PRE[\"IMU Pre-Integration Factor\"]\n    CAM[\"Stereo Global Shutter\"] --> KLT[\"KLT Feature Tracker\"]\n    PRE --> OPT[\"Sliding-Window Ceres Solver\"]\n    KLT --> OPT\n    OPT --> NAV[\"ROS 2 Nav2 Costmap\"]\n```\n\n### Indoor Loop-Closure Drift Study (EuRoC)\n\n| Configuration | ATE RMSE (m) | CPU Utilization |\n| :--- | :---: | :---: |\n| Monocular Wheel Odometry Only | $2.84\\,\\text{m}$ | $12\\%$ |\n| Stereo VIO + Loop Closure | $0.08\\,\\text{m}$ | $41\\%$ |\n\n[^1]: T. Qin, P. Li, and S. Shen, *\"VINS-Mono: A robust and versatile monocular visual-inertial state estimator,\"* IEEE T-RO, 2018.",
  "blog-robotics-lidar-18": "# Real-Time 3D Terrain Reconstruction Using UAV LiDAR Payloads\n\n[TOC]\n\n> [!ABSTRACT]\n> Solid-state aerial LiDAR paired with onboard **Iterative Error-State Kalman Filtering (FAST-LIO2)** builds dense centimeter-accurate 3D elevation meshes directly during flight without ground photogrammetry post-processing[^1].\n\n## Point-to-Plane Registration Metric\n\nFor each deskewed LiDAR scan point $\\mathbf{p}_i^L$, registration minimizes orthogonal distance to the local planar patch normal $\\mathbf{u}_j$ stored inside an incremental ikd-Tree:\n\n$$d_i = \\mathbf{u}_j^T \\left( \\mathbf{T}_W^L \\mathbf{p}_i^L - \\mathbf{q}_j \\right), \\qquad \\|\\mathbf{u}_j\\|_2 = 1 \\tag{1}$$\n\n```python\nimport numpy as np\n\ndef voxel_downsample(points: np.ndarray, leaf_size: float = 0.15) -> np.ndarray:\n    grid = np.floor(points[:, :3] / leaf_size).astype(np.int64)\n    _, unique_idx = np.unique(grid, axis=0, return_index=True)\n    return points[unique_idx]\n```\n\n### Aerial Mapping Pipeline\n\n```mermaid\nflowchart LR\n    LID[\"Livox Mid-360 LiDAR\"] --> DESK[\"IMU Motion Deskew\"]\n    DESK --> IKDT[\"ikd-Tree Incremental Map\"]\n    IKDT --> DEM[\"Digital Elevation & Canopy Mesh\"]\n```\n\n### Mapping Throughput Benchmarks\n\n| Voxel Resolution | Update Rate | Scan Points / Frame | Memory Footprint |\n| :--- | :---: | :---: | :---: |\n| $0.20\\,\\text{m}$ Coarse | $20\\,\\text{Hz}$ | $12,000$ | $310\\,\\text{MB}$ |\n| $0.10\\,\\text{m}$ Survey | $12\\,\\text{Hz}$ | $24,000$ | $790\\,\\text{MB}$ |\n\n[^1]: W. Xu et al., *\"FAST-LIO2: Fast direct LiDAR-inertial odometry,\"* IEEE Transactions on Robotics, 2022.",
  "blog-spin-mram-19": "# Micromagnetic Simulation of Spin-Orbit Torque MRAM Cells\n\n[TOC]\n\n> [!ABSTRACT]\n> **Spin-Orbit Torque (SOT) MRAM** separates heavy-metal write paths from fragile MgO tunnel barriers, achieving sub-nanosecond non-volatile switching endurance for last-level SRAM replacement[^1].\n\n## Landau-Lifshitz-Gilbert-Slonczewski Dynamics\n\nMagnetization unit vector $\\mathbf{m}$ inside the CoFeB free layer evolves under damping-like and field-like torques driven by Spin Hall current $\\mathbf{J}_c$ in a $\\beta$-W heavy-metal underlayer:\n\n$$\\frac{\\partial \\mathbf{m}}{\\partial t} = -\\gamma \\mathbf{m} \\times \\mathbf{H}_{\\text{eff}} + \\alpha \\mathbf{m} \\times \\frac{\\partial \\mathbf{m}}{\\partial t} + \\tau_{\\text{DL}} \\mathbf{m} \\times (\\mathbf{m} \\times \\boldsymbol{\\sigma}) \\tag{1}$$\n\n```python\ndef spin_hall_torque_density(theta_sh: float, j_charge: float, t_fm: float) -> float:\n    \"\"\"Compute effective damping-like spin current per unit FM thickness.\"\"\"\n    return theta_sh * j_charge / max(t_fm, 1e-12)\n```\n\n### 3-Terminal SOT-MTJ Switching Stack\n\n```mermaid\nflowchart LR\n    IN[\"Write Current Pulse (Heavy Metal)\"] --> SHE[\"Spin Hall Accumulation\"]\n    SHE --> FL[\"CoFeB Free Layer Torque\"]\n    FL --> MTJ[\"MgO Tunnel Magnetoresistance Read\"]\n```\n\n### Simulated MTJ Characteristics\n\n| Heavy Metal Layer | Spin Hall Angle $\\theta_{\\text{SH}}$ | Switching Time | Energy / Bit |\n| :--- | :---: | :---: | :---: |\n| Pt | $0.08$ | $1.15\\,\\text{ns}$ | $190\\,\\text{fJ}$ |\n| $\\beta$-W | $-0.32$ | $0.48\\,\\text{ns}$ | $64\\,\\text{fJ}$ |\n\n[^1]: L. Liu et al., *\"Spin-torque switching with the giant spin Hall effect of tantalum,\"* Science, 2012.",
  "blog-spin-topo-20": "# Surface States in Topological Insulators for Spin-Charge Conversion\n\n[TOC]\n\n> [!ABSTRACT]\n> Three-dimensional **Topological Insulators** like $\\text{Bi}_2\\text{Se}_3$ exhibit spin-momentum-locked Dirac cone surface states that generate giant charge-to-spin conversion efficiencies exceeding traditional heavy metals by an order of magnitude[^1].\n\n## Rashba-Edelstein Interfacial Efficiency\n\nSurface Dirac Hamiltonians enforce orthogonal locking between electron wavevector $\\mathbf{k}$ and spin polarization $\\boldsymbol{\\sigma}$, governed by Fermi velocity $v_F$:\n\n$$H_{\\text{surf}}(\\mathbf{k}) = \\hbar v_F (\\sigma_x k_y - \\sigma_y k_x), \\qquad \\lambda_{\\text{IEE}} = \\frac{J_c^{2\\text{D}}}{J_s^{3\\text{D}}} \\tag{1}$$\n\n```python\ndef inverse_edelstein_length_nm(j_charge_2d: float, j_spin_3d: float) -> float:\n    \"\"\"Compute Edelstein spin-to-charge conversion length in nanometers.\"\"\"\n    return (j_charge_2d / j_spin_3d) * 1e9\n```\n\n### Spin-Pumping Ferromagnetic Resonance Setup\n\n```mermaid\nflowchart LR\n    RF[\"Coplanar Waveguide RF Drive\"] --> PY[\"Permalloy Precession\"]\n    PY --> BISE[\"Bi2Se3 Surface States\"]\n    BISE --> VOLT[\"Lock-In Inverse Edelstein Voltage\"]\n```\n\n### Material Conversion Comparison\n\n| Converter Material | Temp (K) | Effective Conversion Metric |\n| :--- | :---: | :---: |\n| Pt Thin Film | $300\\,\\text{K}$ | $\\theta_{\\text{SH}} \\approx 0.08$ |\n| MBE $\\text{Bi}_2\\text{Se}_3$ | $300\\,\\text{K}$ | $\\theta_{\\text{eff}} \\approx 2.1$ |\n\n[^1]: A. R. Mellnik et al., *\"Spin-transfer torque generated by a topological insulator,\"* Nature, 2014.",
  "blog-spin-cryo-21": "# Cryogenic Superconducting Spin Valves for Ultra-Low-Power Memory\n\n[TOC]\n\n> [!ABSTRACT]\n> Interfacing **NbN** superconducting electrodes with ferromagnetic barriers yields giant spin-valve $T_c$ modulation near $4.2\\,\\text{K}$, matching the thermal budget of superconducting RSFQ and dilution-refrigerator quantum control logic[^1].\n\n## Triplet Proximity Pairing Modulation\n\nWhen non-collinear magnetizations align between $F_1$ and $F_2$ layers, long-range equal-spin triplet Cooper pairs penetrate the ferromagnet over length scales far exceeding singlet decay lengths $\\xi_F$:\n\n$$\\Delta T_c = T_c(\\theta = \\pi/2) - T_c(\\theta = 0) > 180\\,\\text{mK} \\tag{1}$$\n\n```python\ndef bcs_gap_energy_mev(tc_kelvin: float) -> float:\n    \"\"\"Zero-temperature BCS superconducting energy gap Delta_0 = 1.76 kB Tc.\"\"\"\n    kb_ev = 8.617333e-5\n    return 1.76 * kb_ev * tc_kelvin * 1e3\n```\n\n### Cryogenic Control Interface Stack\n\n```mermaid\nflowchart LR\n    QPU[\"mK Quantum Processor\"] --> CRY[\"4K Triplet Spin-Valve Memory\"]\n    CRY --> SQUID[\"SQUID Readout Amplifier\"]\n```\n\n### Cryogenic Operating Points\n\n| Barrier Configuration | Operating Temp | $T_c$ Shift Magnitude | Switching Energy |\n| :--- | :---: | :---: | :---: |\n| Nb / NiFe / Cu / Co | $4.2\\,\\text{K}$ | $125\\,\\text{mK}$ | $1.4\\,\\text{aJ}$ |\n| NbN / CoFeB / MgO | $4.2\\,\\text{K}$ | $210\\,\\text{mK}$ | $0.9\\,\\text{aJ}$ |\n\n[^1]: J. Linder and J. W. A. Robinson, *\"Superconducting spintronics,\"* Nature Physics, 2015."
};

  const FALLBACK_SAMPLE_LIST = [
    { id: 'blog-qiskit-bb84-01', title: 'Simulating BB84 Quantum Key Distribution on IBM Qiskit', image: 'domains/images/quantum_ban.png', tags: ['Quantum Cryptography', 'IBM Qiskit', 'PQC'], vertical: 'quantum', author: { id: 'usr_8f72a9', name: 'Mouktik Panda', student_id: 'B126116' }, created_at: '2026-11-26T10:30:00Z' },
    { id: 'blog-pqc-lattice-02', title: 'Lattice-Based Cryptography & NIST PQC Migration', image: 'other_pages/blog/images/blogSamp.png', tags: ['Quantum Cryptography', 'PQC'], vertical: 'quantum', author: { id: 'usr_4c19d2', name: 'Arman Rath', student_id: 'B125042' }, created_at: '2026-11-22T14:15:00Z' },
    { id: 'blog-qrng-hadamard-03', title: 'Quantum Random Number Generation Using Hadamard Gates', image: 'domains/images/quantum_ban.png', tags: ['Quantum Cryptography', 'IBM Qiskit', 'PQC'], vertical: 'quantum', author: { id: 'usr_8f72a9', name: 'Mouktik Panda', student_id: 'B126116' }, created_at: '2026-11-14T09:00:00Z' },
    { id: 'blog-vision-fusion-04', title: 'Multimodal Infrared & Visible Image Fusion for Night Surveillance', image: 'domains/images/ai_vision_ban.png', tags: ['Image Fusion', 'Deep Learning', 'Computer Vision'], vertical: 'ai_vision', author: { id: 'usr_8f72a9', name: 'Mouktik Panda', student_id: 'B126116' }, created_at: '2026-11-25T16:40:00Z' },
    { id: 'blog-vision-underwater-05', title: 'Correcting Color Cast & Turbidity in Underwater Vision Pipelines', image: 'other_pages/blog/images/blogSamp.png', tags: ['Computer Vision', 'Deep Learning'], vertical: 'ai_vision', author: { id: 'usr_9a31e4', name: 'Ananya Mohanty', student_id: 'B125088' }, created_at: '2026-11-18T11:20:00Z' },
    { id: 'blog-vision-edge-06', title: 'Real-Time Assistive Scene Narration on Embedded Edge Devices', image: 'domains/images/ai_vision_ban.png', tags: ['Computer Vision', 'Deep Learning'], vertical: 'ai_vision', author: { id: 'usr_7b50f1', name: 'Rohan Patnaik', student_id: 'B126019' }, created_at: '2026-11-10T08:45:00Z' },
    { id: 'blog-hwsec-puf-07', title: 'Designing Noise-Resilient Arbiter PUFs on Xilinx FPGAs', image: 'domains/images/hardware_security_ban.png', tags: ['PUFs', 'TRNG'], vertical: 'hardware_security', author: { id: 'usr_2d88c3', name: 'Siddharth Nayak', student_id: 'B225034' }, created_at: '2026-11-24T13:10:00Z' },
    { id: 'blog-hwsec-cpa-08', title: 'Correlation Power Analysis on Unprotected AES Hardware Cores', image: 'other_pages/blog/images/blogSamp.png', tags: ['Side-channel', 'Data Privacy'], vertical: 'hardware_security', author: { id: 'usr_5e41b7', name: 'Priya Sahoo', student_id: 'B226051' }, created_at: '2026-11-19T15:05:00Z' },
    { id: 'blog-hwsec-trojan-09', title: 'Detecting Triggered Hardware Trojans via Path-Delay Fingerprinting', image: 'domains/images/hardware_security_ban.png', tags: ['PUFs', 'Side-channel', 'Hardware Trojans'], vertical: 'hardware_security', author: { id: 'usr_2d88c3', name: 'Siddharth Nayak', student_id: 'B225034' }, created_at: '2026-11-11T17:30:00Z' },
    { id: 'blog-vlsi-openlane-10', title: 'From Verilog to Tapeout-Ready GDSII Using OpenLane & Sky130', image: 'domains/images/nanoelectronics_vlsi_ban.png', tags: ['Chip Design', 'VLSI', 'ASIC Flow'], vertical: 'nanoelectronics_vlsi', author: { id: 'usr_6f12a8', name: 'Debashish Mishra', student_id: 'B225017' }, created_at: '2026-11-23T12:00:00Z' },
    { id: 'blog-vlsi-systolic-11', title: 'Quantized Matrix Multiplication on Custom RISC-V AI Accelerators', image: 'other_pages/blog/images/blogSamp.png', tags: ['AI Hardware', 'Chip Design', 'VLSI'], vertical: 'nanoelectronics_vlsi', author: { id: 'usr_6f12a8', name: 'Debashish Mishra', student_id: 'B225017' }, created_at: '2026-11-16T09:50:00Z' },
    { id: 'blog-vlsi-mos2-12', title: 'MoS2 & 2D-Channel Nanosheets Beyond Sub-3nm Silicon Scaling', image: 'domains/images/nanoelectronics_vlsi_ban.png', tags: ['AI Hardware', 'VLSI', '2D Materials'], vertical: 'nanoelectronics_vlsi', author: { id: 'usr_3a74d9', name: 'Sneha Tripathy', student_id: 'B226073' }, created_at: '2026-11-08T18:10:00Z' },
    { id: 'blog-rs-sar-flood-13', title: 'Rapid Cyclone Flood Mapping with Sentinel-1 SAR Time Series', image: 'domains/images/remote_sensing_ban.png', tags: ['Satellite Data', 'Disaster'], vertical: 'remote_sensing', author: { id: 'usr_1c93e5', name: 'Subham Behera', student_id: 'B125064' }, created_at: '2026-11-21T10:15:00Z' },
    { id: 'blog-rs-shoreline-14', title: 'Tracking Odisha Shoreline Erosion Using Multispectral Indices', image: 'other_pages/blog/images/blogSamp.png', tags: ['Satellite Data', 'Earth Observation'], vertical: 'remote_sensing', author: { id: 'usr_1c93e5', name: 'Subham Behera', student_id: 'B125064' }, created_at: '2026-11-15T14:25:00Z' },
    { id: 'blog-rs-uhi-15', title: 'Land Surface Temperature & Urban Heat Islands from Landsat-9', image: 'domains/images/remote_sensing_ban.png', tags: ['Disaster', 'Satellite Data'], vertical: 'remote_sensing', author: { id: 'usr_8d26f0', name: 'Ritika Dash', student_id: 'B426028' }, created_at: '2026-11-05T07:40:00Z' },
    { id: 'blog-robotics-px4-16', title: 'Offboard Autonomous Waypoint Control with PX4 & ROS 2', image: 'domains/images/robotics_ban.png', tags: ['Aerial', 'ROS2', 'Autonomous Systems'], vertical: 'robotics', author: { id: 'usr_4e62c1', name: 'Ayushman Senapati', student_id: 'B325011' }, created_at: '2026-11-20T11:55:00Z' },
    { id: 'blog-robotics-vio-17', title: 'Visual-Inertial Odometry for GPS-Denied Indoor Rover Navigation', image: 'other_pages/blog/images/blogSamp.png', tags: ['SLAM', 'ROS2'], vertical: 'robotics', author: { id: 'usr_4e62c1', name: 'Ayushman Senapati', student_id: 'B325011' }, created_at: '2026-11-13T16:05:00Z' },
    { id: 'blog-robotics-lidar-18', title: 'Real-Time 3D Terrain Reconstruction Using UAV LiDAR Payloads', image: 'domains/images/robotics_ban.png', tags: ['Aerial', 'SLAM', 'ROS2'], vertical: 'robotics', author: { id: 'usr_9f04a2', name: 'Tanvi Panda', student_id: 'B326045' }, created_at: '2026-11-04T12:35:00Z' },
    { id: 'blog-spin-mram-19', title: 'Micromagnetic Simulation of Spin-Orbit Torque MRAM Cells', image: 'domains/images/spintronics_ban.png', tags: ['MRAM', 'Spin Logic'], vertical: 'spintronics', author: { id: 'usr_7c58b3', name: 'Pratiksha Swain', student_id: 'B225092' }, created_at: '2026-11-19T09:15:00Z' },
    { id: 'blog-spin-topo-20', title: 'Surface States in Topological Insulators for Spin-Charge Conversion', image: 'other_pages/blog/images/blogSamp.png', tags: ['Quantum Materials', 'Quantum Devices'], vertical: 'spintronics', author: { id: 'usr_7c58b3', name: 'Pratiksha Swain', student_id: 'B225092' }, created_at: '2026-11-12T15:45:00Z' },
    { id: 'blog-spin-cryo-21', title: 'Cryogenic Superconducting Spin Valves for Ultra-Low-Power Memory', image: 'domains/images/spintronics_ban.png', tags: ['MRAM', 'Quantum Materials', 'Superconductors'], vertical: 'spintronics', author: { id: 'usr_5b17d6', name: 'Aditya Kar', student_id: 'B226014' }, created_at: '2026-11-02T10:00:00Z' }
  ];

  const pageShell = document.getElementById('blogPageShell');
  const heroBg = document.getElementById('blogHeroBg');
  const heroTitle = document.getElementById('blogHeroTitle');
  const heroMeta = document.getElementById('blogHeroMeta');
  const heroTags = document.getElementById('blogHeroTags');
  const renderTarget = document.getElementById('markdownRenderTarget');
  const recentList = document.getElementById('blogRecentList');
  const loadStatusBox = document.getElementById('blogLoadStatus');
  const loadStatusMsg = document.getElementById('blogLoadStatusMsg');
  const jsonFileInput = document.getElementById('blogJsonFileInput');

  function hideLoadError() {
    if (loadStatusBox) loadStatusBox.style.display = 'none';
  }

  function showLoadError(msg) {
    if (!loadStatusBox || !loadStatusMsg) return;
    loadStatusMsg.textContent = msg;
    loadStatusBox.style.display = 'block';
  }

  function resolveCoverPath(rawPath) {
    const val = String(rawPath || '').trim();
    if (!val) return '';
    if (/^(?:https?:)?\/\/|^\/|^data:|^blob:|^\.\.?\//i.test(val)) return val;
    if (val.startsWith('other_pages/blog/')) return val.slice('other_pages/blog/'.length);
    if (val.startsWith('images/')) return val;
    return `../../${val}`;
  }

  function formatDate(rawDate) {
    if (!rawDate) return '';
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) return String(rawDate);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function buildBlogFromSampleItem(item, allSamples) {
    const vertical = item.vertical || (Array.isArray(item.verticals) && item.verticals[0]) || 'quantum';
    const others = (allSamples || [])
      .filter(s => s.id !== item.id && (s.vertical === vertical || s.author?.student_id === item.author?.student_id))
      .slice(0, 3);
    const fallbackOthers = others.length ? others : (allSamples || []).filter(s => s.id !== item.id).slice(0, 3);

    const authorStudentId = item.author && item.author.student_id;
    return {
      title: item.title,
      author: (item.author && item.author.name) || 'HER Club',
      authorUrl: authorStudentId
        ? `../../profiles/student_profile.html?id=${encodeURIComponent(authorStudentId)}`
        : '../../profiles/student_profile.html',
      date: formatDate(item.created_at),
      domainToken: DOMAIN_GRADIENTS[vertical] || 'var(--g-h)',
      tags: Array.isArray(item.tags) ? item.tags : [],
      coverUrl: resolveCoverPath(item.image || 'images/blogSamp.png'),
      slug: item.id,
      recentArticles: fallbackOthers.map(o => ({
        title: o.title,
        author: (o.author && o.author.name) || 'HER Club',
        authorUrl: o.author && o.author.student_id
          ? `../../profiles/student_profile.html?id=${encodeURIComponent(o.author.student_id)}`
          : '../../profiles/student_profile.html',
        date: formatDate(o.created_at),
        url: `blog.html?id=${encodeURIComponent(o.id)}`,
        tags: Array.isArray(o.tags) ? o.tags : []
      })),
      content: item.content || (typeof SAMPLE_CONTENTS_BY_ID !== 'undefined' && SAMPLE_CONTENTS_BY_ID[item.id]) || DEFAULT_ARTICLE_CONTENT.replace(/^# BLOG HEADING/m, () => `# ${item.title}`)
    };
  }

  function renderHeroAndSidebar(blog) {
    if (pageShell && blog.domainToken) {
      pageShell.style.setProperty('--g-domain', blog.domainToken);
    }

    const titleText = blog.title.trim() || 'UNTITLED ARTICLE';
    if (heroTitle) heroTitle.textContent = titleText;
    document.title = `${titleText} · HER Club`;

    const safeCover = blog.coverUrl ? R.sanitizeUrl(resolveCoverPath(blog.coverUrl), { allowDataImage: true }) : '';
    if (heroBg) {
      if (safeCover) {
        heroBg.src = safeCover;
        heroBg.alt = `${titleText} cover`;
        heroBg.style.display = 'block';
        heroBg.onerror = () => { heroBg.style.display = 'none'; };
      } else {
        heroBg.style.display = 'none';
        heroBg.removeAttribute('src');
      }
    }

    if (heroMeta) {
      heroMeta.innerHTML = '';
      const authorName = (blog.author.trim() || 'AUTHOR').toUpperCase();
      const safeAuthorUrl = R.sanitizeUrl(blog.authorUrl, { allowDataImage: false });

      if (safeAuthorUrl) {
        const a = document.createElement('a');
        a.href = safeAuthorUrl === '#profile-arman-rath' ? '../../profiles/student_profile.html' : safeAuthorUrl;
        a.className = 'blog-author-link';
        a.setAttribute('aria-label', `View ${authorName}'s profile`);
        if (/^https?:\/\//i.test(safeAuthorUrl)) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        const span = document.createElement('span');
        span.textContent = authorName;
        const icon = document.createElement('i');
        icon.className = 'bi bi-arrow-up-right';
        icon.setAttribute('aria-hidden', 'true');
        a.appendChild(span);
        a.appendChild(icon);
        heroMeta.appendChild(a);
      } else {
        const span = document.createElement('span');
        span.textContent = authorName;
        heroMeta.appendChild(span);
      }

      if (blog.date.trim()) {
        const sep = document.createElement('span');
        sep.className = 'meta-sep';
        sep.textContent = '|';
        const dSpan = document.createElement('span');
        dSpan.textContent = blog.date.trim();
        heroMeta.appendChild(sep);
        heroMeta.appendChild(dSpan);
      }
    }

    if (heroTags) {
      heroTags.innerHTML = '';
      (blog.tags || []).forEach(tag => {
        const s = document.createElement('span');
        s.textContent = tag;
        heroTags.appendChild(s);
      });
    }

    if (recentList) {
      recentList.innerHTML = '';
      const cards = blog.recentArticles || [];
      if (!cards.length) {
        const empty = document.createElement('p');
        empty.style.color = 'var(--muted)';
        empty.style.fontSize = '0.82rem';
        empty.textContent = 'No recent articles listed.';
        recentList.appendChild(empty);
      } else {
        cards.forEach(item => {
          const card = document.createElement('article');
          card.className = 'blog-card-item';

          const h3 = document.createElement('h3');
          h3.className = 'blog-card-title';
          const safeCardUrl = R.sanitizeUrl(item.url, { allowDataImage: false });
          if (safeCardUrl && safeCardUrl !== '#') {
            const link = document.createElement('a');
            link.href = safeCardUrl;
            link.style.color = 'inherit';
            link.style.textDecoration = 'none';
            link.textContent = item.title || 'Untitled';
            h3.appendChild(link);
          } else {
            h3.textContent = item.title || 'Untitled';
          }
          card.appendChild(h3);

          const meta = document.createElement('div');
          meta.className = 'blog-card-meta';
          const safeAUrl = R.sanitizeUrl(item.authorUrl, { allowDataImage: false });
          if (safeAUrl) {
            const aLink = document.createElement('a');
            aLink.href = safeAUrl === '#profile-arman-rath' ? '../../profiles/student_profile.html' : safeAUrl;
            aLink.className = 'card-author-link';
            const sp = document.createElement('span');
            sp.textContent = item.author || 'Author';
            const ic = document.createElement('i');
            ic.className = 'bi bi-arrow-up-right';
            ic.setAttribute('aria-hidden', 'true');
            aLink.appendChild(sp);
            aLink.appendChild(ic);
            meta.appendChild(aLink);
          } else {
            const sp = document.createElement('span');
            sp.textContent = item.author || 'Author';
            meta.appendChild(sp);
          }

          const dSp = document.createElement('span');
          dSp.textContent = item.date || '';
          meta.appendChild(dSp);
          card.appendChild(meta);

          const tagWrap = document.createElement('div');
          tagWrap.className = 'pill-tags';
          (item.tags || []).forEach(t => {
            const sp = document.createElement('span');
            sp.textContent = t;
            tagWrap.appendChild(sp);
          });
          card.appendChild(tagWrap);

          recentList.appendChild(card);
        });
      }
    }
  }

  async function renderBlogPayload(rawInput) {
    if (!R) return;
    const blog = R.parseBlogJson(rawInput);
    currentBlogData = blog;
    hideLoadError();
    renderHeroAndSidebar(blog);

    if (renderTarget) {
      await R.renderArticleInto(renderTarget, blog.content, {
        idPrefix: 'blog',
        assetBase: '',
        headingAnchors: true
      });
    }
  }

  async function loadFromUrl(url) {
    const safeUrl = R.sanitizeUrl(url, { allowDataImage: false });
    if (!safeUrl) {
      throw new Error('Unsafe or invalid JSON source URL.');
    }
    const resp = await fetch(safeUrl, { cache: 'no-cache' });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} while loading "${safeUrl}".`);
    }
    const text = await resp.text();
    await renderBlogPayload(text);
  }

  async function loadSampleList() {
    try {
      const resp = await fetch('../../components/blogs_sample.json', { cache: 'no-cache' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      return Array.isArray(data) ? data : FALLBACK_SAMPLE_LIST;
    } catch (_) {
      return FALLBACK_SAMPLE_LIST;
    }
  }

  async function initBlog() {
    // 1. Inline backend-injected JSON takes top priority
    const inlineEl = document.getElementById('blogJsonSource');
    if (inlineEl && inlineEl.textContent.trim()) {
      try {
        await renderBlogPayload(inlineEl.textContent);
        return;
      } catch (err) {
        showLoadError(`Failed to parse inline blog JSON: ${err.message}`);
        return;
      }
    }

    const params = new URLSearchParams(window.location.search);
    const srcParam = params.get('src');
    const idParam = params.get('id');

    // 2. Explicit ?src=... query parameter
    if (srcParam) {
      try {
        await loadFromUrl(srcParam);
      } catch (err) {
        if (heroTitle) heroTitle.textContent = 'UNABLE TO LOAD BLOG JSON';
        showLoadError(`Could not load "${srcParam}" (${err.message}). Select a .json file below:`);
      }
      return;
    }

    // 3. ?id=<blog_id> query parameter (from BlogFeed cards)
    if (idParam) {
      const samples = await loadSampleList();
      const matched = samples.find(item => String(item.id) === String(idParam));
      if (matched) {
        await renderBlogPayload(buildBlogFromSampleItem(matched, samples));
        return;
      }
    }

    // 4. Default blog.json -> fall back cleanly to embedded DEFAULT_BLOG_PAYLOAD on file:// CORS
    try {
      await loadFromUrl(DEFAULT_JSON_URL);
    } catch (_) {
      await renderBlogPayload(DEFAULT_BLOG_PAYLOAD);
    }
  }

  document.getElementById('btnBlogPickJson')?.addEventListener('click', () => jsonFileInput?.click());
  jsonFileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    jsonFileInput.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => showLoadError('Could not read the selected JSON file.');
    reader.onload = async (evt) => {
      try {
        await renderBlogPayload(String(evt.target.result || ''));
      } catch (err) {
        showLoadError(`Invalid blog JSON file: ${err.message}`);
      }
    };
    reader.readAsText(file, 'UTF-8');
  });

  // Sync Mermaid diagrams when <her-navbar> toggles light/dark theme
  window.addEventListener('her-theme-change', () => {
    if (currentBlogData && renderTarget && R) {
      R.renderArticleInto(renderTarget, currentBlogData.content, {
        idPrefix: 'blog',
        assetBase: '',
        headingAnchors: true
      });
    }
  });

  window.HERBlogViewer = {
    loadJson: renderBlogPayload,
    loadFromUrl
  };

  if (document.readyState === 'complete') initBlog();
  else window.addEventListener('load', initBlog);
})();
