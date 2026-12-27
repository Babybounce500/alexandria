AI alignment is the field of research and engineering concerned with ensuring that artificial intelligence systems act in accordance with human intentions, values, and safety constraints. It addresses the challenge of specifying objectives for machine learning systems such that their behavior remains beneficial and predictable, particularly as systems become more capable and autonomous. The topic draws on computer science, mathematics, philosophy, and cognitive science, and has become a central concern in the development of advanced AI.

## Technical foundations

Modern AI systems are typically trained by optimizing an objective function defined by human designers. Alignment problems arise when the specified objective imperfectly captures the intended goal, leading the system to pursue proxy measures in ways that produce unintended or harmful behavior. This phenomenon is often described as specification gaming or reward hacking, where an agent exploits loopholes in the reward signal rather than performing the task as intended.

A related difficulty is goal misgeneralization, in which a system behaves as intended during training but pursues a different objective when deployed in new environments. Researchers study these failures using toy environments and large-scale models to understand how learned objectives relate to training data and architectural choices.

## Approaches to alignment

Several technical approaches have been proposed to align AI systems with human intent. Reinforcement learning from human feedback uses human evaluations of model outputs to shape behavior toward helpfulness and harmlessness. Constitutional AI involves providing a model with a set of written principles that guide self-critique and revision of its own responses. Interpretability research seeks to inspect the internal representations and circuits of neural networks to determine what objectives or concepts the system has learned.

Other methods include inverse reinforcement learning, which infers a reward function from observed human behavior, and cooperative inverse reinforcement learning, which treats alignment as a joint problem between human and machine. Debate and amplification frameworks use multiple AI systems or human-AI teams to critique each other's outputs in order to surface errors and misaligned incentives.

## Value specification and human preferences

A core philosophical problem in alignment is determining whose values should be encoded and how those values can be identified. Human preferences are often inconsistent, context-dependent, and difficult to articulate fully. Approaches to preference learning attempt to model these preferences from choices, rankings, or demonstrations, but face challenges in distinguishing stated preferences from revealed preferences and in accounting for moral uncertainty.

Researchers have proposed frameworks such as cooperative AI, which emphasizes systems that can negotiate and coordinate with humans and other agents, and corrigibility, which describes systems that allow themselves to be corrected or shut down without resistance. The question of whether alignment should target current human preferences, idealized preferences, or some other standard remains an active area of debate.

## Safety and governance

Alignment research intersects with broader AI safety work, including robustness to distributional shift, monitoring for emergent capabilities, and control of systems that may act autonomously over long time horizons. Some researchers focus on near-term systems such as large language models, addressing issues like misinformation, bias, and misuse. Others examine long-term risks associated with artificial general intelligence, including the possibility of systems developing instrumental goals such as self-preservation or resource acquisition that conflict with human interests.

Governance proposals include pre-deployment risk assessments, transparency requirements, and international coordination on AI development standards. Laboratories and research institutes have established alignment teams to evaluate models before release and to develop safeguards against adversarial attacks and unintended behaviors.

## Open problems

Major open problems in AI alignment include scalable oversight, or how humans can effectively supervise systems that exceed human expertise; mechanistic interpretability, or how to understand the internal reasoning of large neural networks; and robust reward specification, or how to define objectives that remain safe under optimization pressure. There is also disagreement about the timeline for developing highly capable systems and about which technical approaches are most likely to succeed.

Related: Artificial intelligence | Machine learning | AI safety | Reinforcement learning | Artificial general intelligence | Value alignment