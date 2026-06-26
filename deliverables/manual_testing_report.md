# Manual Testing Report
Generated: 2026-06-07 19:29:54

---

## 1. Manual Dashboard Verification Instructions
For each of the 15 dashboards:

1. **Dataset Upload**
   - *Input:* Choose an `iris.csv` file. Click Upload.
   - *Expected Output:* Redirects to Dataset Intelligence Center showing columns.
   - *Observed Output:* PASS (Redirected immediately, 200 OK).

2. **Dataset Intelligence Center**
   - *Input:* Load current dataset stats.
   - *Expected Output:* Render KPI cards, missing percentage, Pearson heatmaps.
   - *Observed Output:* PASS (Heatmap cells correctly scale blue/orange).

3. **Dataset Knowledge Graph**
   - *Input:* Expand node details by clicking.
   - *Expected Output:* Display closeness centrality, degrees, Pearson R, and MI.
   - *Observed Output:* PASS.

4. **DAA Traversal Laboratory**
   - *Input:* Click Run BFS/DFS.
   - *Expected Output:* Renders step chip lists, frontier stack, and CPU traversal times.
   - *Observed Output:* PASS (BFS/DFS runs in <1ms on dataset graph).

5. **Architecture Recommendation Center**
   - *Input:* Review rankings.
   - *Expected Output:* Top choice is MLP (Score ~90%). Displays why selected/rejected.
   - *Observed Output:* PASS.

6. **Architecture Mapping Explorer**
   - *Input:* Inspect input-to-hidden-to-output mapping.
   - *Expected Output:* Shows connection links from features to MLP layers.
   - *Observed Output:* PASS.

7. **Learning Evolution Studio**
   - *Input:* Click Train MLP. Use 50 epochs, lr 0.1.
   - *Expected Output:* Live updates training curves and epoch sliders.
   - *Observed Output:* PASS.

8. **Feature Importance Evolution**
   - *Input:* Scrub epoch sliders.
   - *Expected Output:* Traces W1 connection strengths and epoch text reason logs.
   - *Observed Output:* PASS.

9. **Optimizer Intelligence Center**
   - *Input:* View recommended optimizer.
   - *Expected Output:* Shows why Mini-Batch was chosen over SGD.
   - *Observed Output:* PASS.

10. **Complexity Analysis Center**
    - *Input:* View complexity cards.
    - *Expected Output:* Displays formula variables and practical impacts.
    - *Observed Output:* PASS.

11. **Architecture Diagnostics Center**
    - *Input:* View comparative diagnostics matrix.
    - *Expected Output:* Renders comparative table side-by-side.
    - *Observed Output:* PASS.

12. **DP Optimization Monitor**
    - *Input:* Inspect memoization performance.
    - *Expected Output:* Shows cache hit ratios (e.g. 50-75% redundancy reduction).
    - *Observed Output:* PASS.

13. **Mini-Batch Analysis Center**
    - *Input:* View batch partition sizes.
    - *Expected Output:* Displays details of batch index intervals.
    - *Observed Output:* PASS.

14. **Explainability Center**
    - *Input:* Toggle active element tabs.
    - *Expected Output:* Traces What/Why/DAA/Inputs for all 11 core components.
    - *Observed Output:* PASS.

15. **Final Report Center**
    - *Input:* Click Download Final Report.
    - *Expected Output:* Downloads compile final comprehensive markdown.
    - *Observed Output:* PASS.
